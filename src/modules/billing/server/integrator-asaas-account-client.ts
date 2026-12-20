import { asaasRequest, type AsaasEnvironment } from './integrator-asaas-http';

export type AsaasMyAccount = {
  readonly name?: string;
  readonly tradingName?: string;
  readonly cpfCnpj?: string;
  readonly email?: string;
  readonly accountNumber?: { readonly agency?: string; readonly account?: string };
  readonly status?: string;
  readonly commercialInfo?: { readonly status?: string };
  readonly bankAccountInfo?: { readonly status?: string };
  readonly documentation?: { readonly status?: string };
};

export type AsaasWebhookRecord = {
  readonly id: string;
  readonly name?: string;
  readonly url: string;
  readonly enabled?: boolean;
  readonly interrupted?: boolean;
  readonly events?: readonly string[];
};

export type AsaasWebhookPayload = {
  readonly name: string;
  readonly url: string;
  readonly email?: string;
  readonly enabled: boolean;
  readonly interrupted: boolean;
  readonly authToken?: string;
  readonly sendType: 'SEQUENTIALLY' | 'NON_SEQUENTIALLY';
  readonly events: readonly string[];
};

type ListWebhooksResponse = {
  readonly data?: readonly AsaasWebhookRecord[];
  readonly totalCount?: number;
};

export const INTEGRATOR_ASAAS_WEBHOOK_EVENTS = [
  'PAYMENT_RECEIVED',
  'PAYMENT_CONFIRMED',
  'PAYMENT_REFUNDED',
  'PAYMENT_CHARGEBACK_REQUESTED',
  'PAYMENT_DELETED',
] as const;

export function getMyAccount(environment: AsaasEnvironment, apiKey: string): Promise<AsaasMyAccount> {
  return asaasRequest<AsaasMyAccount>({
    environment,
    apiKey,
    method: 'GET',
    path: '/myAccount',
  });
}

export async function listWebhooks(
  environment: AsaasEnvironment,
  apiKey: string,
): Promise<readonly AsaasWebhookRecord[]> {
  const response = await asaasRequest<ListWebhooksResponse>({
    environment,
    apiKey,
    method: 'GET',
    path: '/webhooks?limit=20',
  });
  return Array.isArray(response.data) ? response.data : [];
}

export function createWebhook(
  environment: AsaasEnvironment,
  apiKey: string,
  payload: AsaasWebhookPayload,
): Promise<AsaasWebhookRecord> {
  return asaasRequest<AsaasWebhookRecord>({
    environment,
    apiKey,
    method: 'POST',
    path: '/webhooks',
    body: payload,
  });
}

export function updateWebhook(
  environment: AsaasEnvironment,
  apiKey: string,
  webhookId: string,
  payload: AsaasWebhookPayload,
): Promise<AsaasWebhookRecord> {
  return asaasRequest<AsaasWebhookRecord>({
    environment,
    apiKey,
    method: 'PUT',
    path: `/webhooks/${encodeURIComponent(webhookId)}`,
    body: payload,
  });
}

export function deleteWebhook(
  environment: AsaasEnvironment,
  apiKey: string,
  webhookId: string,
): Promise<{ readonly deleted?: boolean }> {
  return asaasRequest<{ readonly deleted?: boolean }>({
    environment,
    apiKey,
    method: 'DELETE',
    path: `/webhooks/${encodeURIComponent(webhookId)}`,
  });
}
