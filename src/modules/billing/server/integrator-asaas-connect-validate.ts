import { ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import { AsaasApiError, type AsaasEnvironment } from './integrator-asaas-http';
import { getMyAccount, type AsaasMyAccount } from './integrator-asaas-account-client';
import { ensureIntegratorAsaasWebhook } from './integrator-asaas-webhook-setup';
import { saveAsaasConnectFailure } from './integrator-asaas-account-persist';

function isAccountPending(profile: AsaasMyAccount): boolean {
  const states = [
    profile.status,
    profile.commercialInfo?.status,
    profile.bankAccountInfo?.status,
    profile.documentation?.status,
  ];
  return states.some((entry) => entry === 'PENDING' || entry === 'AWAITING_APPROVAL' || entry === 'REJECTED');
}

export async function validateKeyAndWebhook(input: {
  readonly session: Session;
  readonly targetOrgId: string;
  readonly integratorName: string;
  readonly environment: AsaasEnvironment;
  readonly webhookSlug: string;
  readonly apiKey: string;
}): Promise<{ readonly webhookId: string; readonly authToken: string }> {
  let profile: AsaasMyAccount;
  try {
    profile = await getMyAccount(input.environment, input.apiKey);
  } catch (error) {
    const authFail = error instanceof AsaasApiError && (error.status === 401 || error.status === 403);
    const message = authFail
      ? 'Chave inválida ou copiada incompleta. Confira no painel do Asaas.'
      : error instanceof Error
        ? error.message
        : 'Falha ao validar chave.';
    await saveAsaasConnectFailure({
      session: input.session,
      targetOrgId: input.targetOrgId,
      environment: input.environment,
      webhookSlug: input.webhookSlug,
      status: authFail ? 'INVALID_KEY' : 'WEBHOOK_ERROR',
      message,
    });
    throw new ValidationError(message, { apiKey: [message] });
  }
  if (isAccountPending(profile)) {
    const message = 'Conta Asaas ainda em análise ou pendente de aprovação para cobrar.';
    await saveAsaasConnectFailure({
      session: input.session,
      targetOrgId: input.targetOrgId,
      environment: input.environment,
      webhookSlug: input.webhookSlug,
      status: 'ACCOUNT_PENDING',
      message,
    });
    throw new ValidationError(message, { apiKey: [message] });
  }
  try {
    return await ensureIntegratorAsaasWebhook({
      environment: input.environment,
      apiKey: input.apiKey,
      webhookSlug: input.webhookSlug,
      integratorName: input.integratorName,
      accountEmail: profile.email,
    });
  } catch (error) {
    const message = (
      error instanceof Error ? error.message : 'Falha ao configurar webhook automático no Asaas.'
    ).slice(0, 280);
    await saveAsaasConnectFailure({
      session: input.session,
      targetOrgId: input.targetOrgId,
      environment: input.environment,
      webhookSlug: input.webhookSlug,
      status: 'WEBHOOK_ERROR',
      message,
    });
    throw new ValidationError(message, { apiKey: [message] });
  }
}
