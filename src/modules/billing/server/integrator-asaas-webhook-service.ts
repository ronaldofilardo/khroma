import { createHash, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { executeSystemTransaction } from '@/server/tenant-transaction';
import { decryptField } from '@/lib/encrypt';
import { UnauthorizedError, ValidationError } from '@/server/errors';
import { INTEGRATOR_ASAAS_WEBHOOK_EVENTS } from '@/modules/billing/domain/asaas-status-rules';
import { getPayment } from './integrator-asaas-payment-client';
import { applyIntegratorAsaasWebhookTransition } from './integrator-asaas-webhook-transitions';

const webhookPayloadSchema = z.object({
  id: z.string().trim().min(1).max(80),
  event: z.enum(INTEGRATOR_ASAAS_WEBHOOK_EVENTS),
  payment: z.object({
    id: z.string().trim().min(1).max(80),
    externalReference: z.string().optional(),
  }),
});

const TERMINAL_OUTCOMES = new Set(['PROCESSED', 'IGNORED', 'VERIFICATION_FAILED', 'TEST_CONFIRMED', 'AMOUNT_MISMATCH', 'NOT_FOUND']);

function tokenMatches(provided: string | null, expected: string): boolean {
  if (!provided) return false;
  const providedBuf = Buffer.from(provided, 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');
  if (providedBuf.length !== expectedBuf.length) return false;
  return timingSafeEqual(providedBuf, expectedBuf);
}

/**
 * Webhook dedicado por integrador (3 fases, R-30 / R-39 / R-40):
 * A) leitura curta + validação timingSafeEqual + checagem de duplicata;
 * B) fetch-back HTTP fora da transação Prisma (erro transitório → HTTP 503);
 * C) escrita curta com trava anti-IDOR e idempotência em `AsaasEvent`.
 */
export async function processIntegratorAsaasWebhook(input: {
  readonly slug: string;
  readonly accessToken: string | null;
  readonly rawBody: string;
}): Promise<{ readonly outcome: string }> {
  let rawJson: unknown;
  try {
    rawJson = JSON.parse(input.rawBody);
  } catch {
    throw new ValidationError('JSON de webhook inválido.');
  }
  const parsed = webhookPayloadSchema.safeParse(rawJson);
  if (!parsed.success) {
    throw new ValidationError('Payload de webhook inválido.', parsed.error.flatten().fieldErrors);
  }
  const payload = parsed.data;

  const auth = await executeSystemTransaction(async (tx) => {
    const account = await tx.integratorAsaasAccount.findUnique({
      where: { webhookSlug: input.slug },
      select: {
        id: true, organizationId: true, environment: true,
        apiKeyEncrypted: true, webhookTokenEncrypted: true, deletedAt: true,
      },
    });
    if (!account || account.deletedAt !== null || !account.webhookTokenEncrypted || !account.apiKeyEncrypted) {
      return null;
    }
    const existing = await tx.asaasEvent.findUnique({ where: { eventId: payload.id }, select: { id: true, outcome: true } });
    return { account, existing };
  });

  if (!auth) throw new UnauthorizedError('Webhook não autorizado.');
  if (!tokenMatches(input.accessToken, decryptField(auth.account.webhookTokenEncrypted!))) {
    throw new UnauthorizedError('Token de webhook inválido.');
  }
  if (auth.existing?.outcome && TERMINAL_OUTCOMES.has(auth.existing.outcome)) {
    return { outcome: 'DUPLICATE' };
  }

  const verifiedPayment = await getPayment(auth.account.environment, decryptField(auth.account.apiKeyEncrypted!), payload.payment.id);
  const payloadHash = createHash('sha256').update(input.rawBody).digest('hex');
  return applyIntegratorAsaasWebhookTransition({
    account: { id: auth.account.id, organizationId: auth.account.organizationId, environment: auth.account.environment },
    existingEventId: auth.existing?.id,
    eventId: payload.id,
    eventType: payload.event,
    payloadHash,
    verifiedPayment,
  });
}
