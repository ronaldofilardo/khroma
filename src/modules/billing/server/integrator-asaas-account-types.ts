import type { AsaasEnvironment } from './integrator-asaas-http';

export type IntegratorAsaasAccountSummary = {
  readonly usesAsaas: boolean;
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
  usesAsaas: false,
  status: 'DISCONNECTED',
  environment: 'PRODUCTION',
  apiKeyLast4: null,
  webhookConfigured: false,
  lastValidatedAt: null,
  lastTestConfirmedAt: null,
  lastSyncAt: null,
  lastError: null,
};
