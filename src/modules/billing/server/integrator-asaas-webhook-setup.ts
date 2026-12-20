import { randomBytes } from 'node:crypto';
import { ValidationError } from '@/server/errors';
import { resolveWebhookPublicUrl, type AsaasEnvironment } from './integrator-asaas-http';
import {
  INTEGRATOR_ASAAS_WEBHOOK_EVENTS,
  createWebhook,
  listWebhooks,
  updateWebhook,
} from './integrator-asaas-account-client';

export async function ensureIntegratorAsaasWebhook(input: {
  readonly environment: AsaasEnvironment;
  readonly apiKey: string;
  readonly webhookSlug: string;
  readonly integratorName: string;
  readonly accountEmail?: string;
}): Promise<{ readonly webhookId: string; readonly authToken: string }> {
  const webhookUrl = resolveWebhookPublicUrl(input.webhookSlug);
  const authToken = randomBytes(24).toString('hex');
  const existing = await listWebhooks(input.environment, input.apiKey);
  const match = existing.find((hook) => hook.url === webhookUrl);
  if (!match && existing.length >= 10) {
    throw new ValidationError(
      'Limite de 10 webhooks atingido nesta conta Asaas. Remova um webhook antigo no Asaas.',
    );
  }
  const payload = {
    name: `KHROMA — ${input.integratorName}`.slice(0, 80),
    url: webhookUrl,
    ...(input.accountEmail ? { email: input.accountEmail } : {}),
    enabled: true,
    interrupted: false,
    authToken,
    sendType: 'SEQUENTIALLY' as const,
    events: [...INTEGRATOR_ASAAS_WEBHOOK_EVENTS],
  };
  const saved = match
    ? await updateWebhook(input.environment, input.apiKey, match.id, payload)
    : await createWebhook(input.environment, input.apiKey, payload);
  return { webhookId: saved.id, authToken };
}
