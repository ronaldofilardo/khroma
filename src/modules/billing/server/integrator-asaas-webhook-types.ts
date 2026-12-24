import type { AsaasEnvironment } from './integrator-asaas-http';

export type WebhookAccountContext = {
  readonly id: string;
  readonly organizationId: string;
  readonly environment: AsaasEnvironment;
};
