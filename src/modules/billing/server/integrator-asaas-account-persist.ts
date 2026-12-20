import { executeTenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { encryptField } from '@/lib/encrypt';
import type { Session } from '@/server/session';
import type { AsaasEnvironment } from './integrator-asaas-http';

export type IntegratorAsaasAccountSummary = {
  readonly status: 'CONNECTED' | 'INVALID_KEY' | 'ACCOUNT_PENDING' | 'WEBHOOK_ERROR' | 'DISCONNECTED';
  readonly environment: AsaasEnvironment;
  readonly apiKeyLast4: string | null;
  readonly webhookConfigured: boolean;
  readonly lastValidatedAt: string | null;
  readonly lastTestConfirmedAt: string | null;
  readonly lastSyncAt: string | null;
  readonly lastError: string | null;
};

export const EMPTY_ASAAS_SUMMARY: IntegratorAsaasAccountSummary = {
  status: 'DISCONNECTED', environment: 'PRODUCTION', apiKeyLast4: null, webhookConfigured: false,
  lastValidatedAt: null, lastTestConfirmedAt: null, lastSyncAt: null, lastError: null,
};

export function toAsaasAccountSummary(record: {
  readonly status: IntegratorAsaasAccountSummary['status'];
  readonly environment: AsaasEnvironment;
  readonly apiKeyLast4: string | null;
  readonly webhookId: string | null;
  readonly webhookTokenEncrypted: string | null;
  readonly lastValidatedAt: Date | null;
  readonly lastTestConfirmedAt: Date | null;
  readonly lastSyncAt: Date | null;
  readonly lastError: string | null;
}): IntegratorAsaasAccountSummary {
  return {
    status: record.status, environment: record.environment, apiKeyLast4: record.apiKeyLast4,
    webhookConfigured: Boolean(record.webhookId && record.webhookTokenEncrypted),
    lastValidatedAt: record.lastValidatedAt?.toISOString() ?? null,
    lastTestConfirmedAt: record.lastTestConfirmedAt?.toISOString() ?? null,
    lastSyncAt: record.lastSyncAt?.toISOString() ?? null,
    lastError: record.lastError,
  };
}

export async function saveAsaasConnectFailure(input: {
  readonly session: Session; readonly targetOrgId: string; readonly environment: AsaasEnvironment;
  readonly webhookSlug: string; readonly status: 'INVALID_KEY' | 'ACCOUNT_PENDING' | 'WEBHOOK_ERROR';
  readonly message: string;
}): Promise<void> {
  await executeTenantTransaction(input.session, 'billing:asaas:manage', async (tx) => {
    const upserted = await tx.integratorAsaasAccount.upsert({
      where: { organizationId: input.targetOrgId },
      create: {
        organizationId: input.targetOrgId, environment: input.environment, webhookSlug: input.webhookSlug,
        status: input.status, lastError: input.message, createdBy: input.session.userId, updatedBy: input.session.userId,
      },
      update: { environment: input.environment, status: input.status, lastError: input.message, updatedBy: input.session.userId },
    });
    await recordAudit(tx, input.session.userId, input.targetOrgId, {
      action: 'CONNECT_INTEGRADOR_ASAAS_ACCOUNT_FAILED',
      entityType: 'IntegratorAsaasAccount',
      entityId: upserted?.id ?? input.targetOrgId,
      after: { status: input.status, environment: input.environment },
    });
  });
}

export async function saveAsaasConnectSuccess(input: {
  readonly session: Session; readonly targetOrgId: string; readonly environment: AsaasEnvironment;
  readonly webhookSlug: string; readonly apiKey: string; readonly apiKeyLast4: string;
  readonly webhookId: string; readonly authToken: string; readonly now: Date;
}): Promise<IntegratorAsaasAccountSummary> {
  const saved = await executeTenantTransaction(input.session, 'billing:asaas:manage', async (tx) => {
    const data = {
      environment: input.environment, apiKeyEncrypted: encryptField(input.apiKey), apiKeyLast4: input.apiKeyLast4,
      webhookId: input.webhookId, webhookTokenEncrypted: encryptField(input.authToken), status: 'CONNECTED' as const,
      lastValidatedAt: input.now, lastError: null, updatedBy: input.session.userId, deletedAt: null,
    };
    const upserted = await tx.integratorAsaasAccount.upsert({
      where: { organizationId: input.targetOrgId },
      create: { organizationId: input.targetOrgId, webhookSlug: input.webhookSlug, createdBy: input.session.userId, ...data },
      update: data,
    });
    await tx.integratorAsaasCustomer.deleteMany({
      where: { organizationId: input.targetOrgId },
    });
    await recordAudit(tx, input.session.userId, input.targetOrgId, {
      action: 'CONNECT_INTEGRADOR_ASAAS_ACCOUNT', entityType: 'IntegratorAsaasAccount', entityId: upserted.id,
      after: { status: 'CONNECTED', environment: input.environment, apiKeyLast4: input.apiKeyLast4, webhookConfigured: true },
    });
    return upserted;
  });
  return {
    status: saved.status, environment: saved.environment, apiKeyLast4: saved.apiKeyLast4, webhookConfigured: true,
    lastValidatedAt: saved.lastValidatedAt?.toISOString() ?? null,
    lastTestConfirmedAt: saved.lastTestConfirmedAt?.toISOString() ?? null,
    lastSyncAt: saved.lastSyncAt?.toISOString() ?? null, lastError: null,
  };
}
