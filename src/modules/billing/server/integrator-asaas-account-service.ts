import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { decryptField } from '@/lib/encrypt';
import { ForbiddenError, ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import { resolveIntegratorAsaasTarget } from './integrator-asaas-scope';
import { AsaasApiError, type AsaasEnvironment } from './integrator-asaas-http';
import { deleteWebhook, getMyAccount, type AsaasMyAccount } from './integrator-asaas-account-client';
import { ensureIntegratorAsaasWebhook } from './integrator-asaas-webhook-setup';
import {
  EMPTY_ASAAS_SUMMARY, saveAsaasConnectFailure, saveAsaasConnectSuccess,
  toAsaasAccountSummary, type IntegratorAsaasAccountSummary,
} from './integrator-asaas-account-persist';

export type { IntegratorAsaasAccountSummary };

const connectInputSchema = z.object({
  apiKey: z.string().trim().min(10, 'Cole a chave de API completa gerada no Asaas.'),
  integratorOrganizationId: z.string().uuid().optional(),
  environment: z.enum(['PRODUCTION', 'SANDBOX']).optional(),
});

function isAccountPending(profile: AsaasMyAccount): boolean {
  const states = [profile.status, profile.commercialInfo?.status, profile.bankAccountInfo?.status, profile.documentation?.status];
  return states.some((entry) => entry === 'PENDING' || entry === 'AWAITING_APPROVAL' || entry === 'REJECTED');
}

export async function getIntegratorAsaasAccountSummary(
  session: Session,
  requestedOrgId?: string,
): Promise<IntegratorAsaasAccountSummary> {
  const target = await resolveIntegratorAsaasTarget(session, requestedOrgId);
  const record = await executeTenantTransaction(session, 'billing:asaas:manage', (tx) =>
    tx.integratorAsaasAccount.findUnique({ where: { organizationId: target.integratorId } }),
  );
  if (!record || record.deletedAt !== null) return EMPTY_ASAAS_SUMMARY;
  return toAsaasAccountSummary(record);
}

async function validateKeyAndWebhook(input: {
  readonly session: Session; readonly targetOrgId: string; readonly integratorName: string;
  readonly environment: AsaasEnvironment; readonly webhookSlug: string; readonly apiKey: string;
}): Promise<{ readonly webhookId: string; readonly authToken: string }> {
  let profile: AsaasMyAccount;
  try {
    profile = await getMyAccount(input.environment, input.apiKey);
  } catch (error) {
    const authFail = error instanceof AsaasApiError && (error.status === 401 || error.status === 403);
    const message = authFail ? 'Chave inválida ou copiada incompleta. Confira no painel do Asaas.' : error instanceof Error ? error.message : 'Falha ao validar chave.';
    await saveAsaasConnectFailure({ session: input.session, targetOrgId: input.targetOrgId, environment: input.environment, webhookSlug: input.webhookSlug, status: authFail ? 'INVALID_KEY' : 'WEBHOOK_ERROR', message });
    throw new ValidationError(message, { apiKey: [message] });
  }
  if (isAccountPending(profile)) {
    const message = 'Conta Asaas ainda em análise ou pendente de aprovação para cobrar.';
    await saveAsaasConnectFailure({ session: input.session, targetOrgId: input.targetOrgId, environment: input.environment, webhookSlug: input.webhookSlug, status: 'ACCOUNT_PENDING', message });
    throw new ValidationError(message, { apiKey: [message] });
  }
  try {
    return await ensureIntegratorAsaasWebhook({ environment: input.environment, apiKey: input.apiKey, webhookSlug: input.webhookSlug, integratorName: input.integratorName, accountEmail: profile.email });
  } catch (error) {
    const message = (error instanceof Error ? error.message : 'Falha ao configurar webhook automático no Asaas.').slice(0, 280);
    await saveAsaasConnectFailure({ session: input.session, targetOrgId: input.targetOrgId, environment: input.environment, webhookSlug: input.webhookSlug, status: 'WEBHOOK_ERROR', message });
    throw new ValidationError(message, { apiKey: [message] });
  }
}

export async function connectIntegratorAsaasAccount(session: Session, rawInput: unknown): Promise<IntegratorAsaasAccountSummary> {
  const parsed = connectInputSchema.safeParse(rawInput);
  if (!parsed.success) throw new ValidationError('Chave de API inválida.', parsed.error.flatten().fieldErrors);
  const target = await resolveIntegratorAsaasTarget(session, parsed.data.integratorOrganizationId);
  if (parsed.data.environment === 'SANDBOX' && session.role !== 'SUPORTE') {
    throw new ForbiddenError('Apenas o SUPORTE pode ativar o modo Sandbox.');
  }
  const current = await executeTenantTransaction(session, 'billing:asaas:manage', (tx) =>
    tx.integratorAsaasAccount.findUnique({ where: { organizationId: target.integratorId } }),
  );
  const environment: AsaasEnvironment = parsed.data.environment ?? current?.environment ?? 'PRODUCTION';
  const webhookSlug = current?.webhookSlug ?? randomBytes(32).toString('hex');
  const apiKey = parsed.data.apiKey;
  const hook = await validateKeyAndWebhook({ session, targetOrgId: target.integratorId, integratorName: target.integratorName, environment, webhookSlug, apiKey });
  return saveAsaasConnectSuccess({ session, targetOrgId: target.integratorId, environment, webhookSlug, apiKey, apiKeyLast4: apiKey.slice(-4), webhookId: hook.webhookId, authToken: hook.authToken, now: new Date() });
}

export async function disconnectIntegratorAsaasAccount(session: Session, requestedOrgId?: string): Promise<void> {
  const target = await resolveIntegratorAsaasTarget(session, requestedOrgId);
  const record = await executeTenantTransaction(session, 'billing:asaas:manage', (tx) =>
    tx.integratorAsaasAccount.findUnique({ where: { organizationId: target.integratorId } }),
  );
  if (!record) return;
  if (record.webhookId && record.apiKeyEncrypted) {
    try { await deleteWebhook(record.environment, decryptField(record.apiKeyEncrypted), record.webhookId); } catch { /* Best-effort */ }
  }
  await executeTenantTransaction(session, 'billing:asaas:manage', async (tx) => {
    await tx.integratorAsaasAccount.update({
      where: { id: record.id },
      data: { apiKeyEncrypted: null, apiKeyLast4: null, webhookId: null, webhookTokenEncrypted: null, status: 'DISCONNECTED', lastError: null, updatedBy: session.userId },
    });
    await tx.integratorAsaasCustomer.deleteMany({ where: { organizationId: target.integratorId } });
    await recordAudit(tx, session.userId, target.integratorId, {
      action: 'DISCONNECT_INTEGRADOR_ASAAS_ACCOUNT', entityType: 'IntegratorAsaasAccount', entityId: record.id,
      before: { status: record.status }, after: { status: 'DISCONNECTED' },
    });
  });
}
