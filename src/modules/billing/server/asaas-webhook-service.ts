import { createHash } from 'node:crypto';
import { executeSystemTransaction } from '@/server/tenant-transaction';
import { ValidationError } from '@/server/errors';
import { isUniqueConstraintError } from '@/server/persistence-errors';
import { asaasEventInputSchema } from '@/modules/billing/types';
import { verifyAsaasPayment } from '@/modules/billing/server/asaas-fetch-back';
import { applyPayment } from './asaas-payment-application-service';
import { applyPaymentDeletion } from './asaas-refund-application-service';

/**
 * Webhook Asaas (Sprint F): idempotência por `event_id`, quitação de cobrança
 * ou relatório, estorno com devolução de taxa e liberação de blocos.
 * Ator do sistema é `null`; toda escrita é auditada com before/after.
 */

type WebhookResult = { readonly outcome: string };

export async function applyAsaasEvent(rawInput: unknown): Promise<WebhookResult> {
  const parsed = asaasEventInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Payload de webhook inválido.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeSystemTransaction(async (tx) => {
    const payloadHash = createHash('sha256').update(JSON.stringify(input.payment)).digest('hex');

    let event;
    try {
      event = await tx.asaasEvent.create({
        data: { eventId: input.eventId, type: input.type, payloadHash },
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) return { outcome: 'DUPLICATE' };
      throw error;
    }

    let outcome: string;
    try {
      if (input.type === 'PAYMENT_RECEIVED') {
        const verification = await verifyAsaasPayment(input.payment.charge);
        if (!verification.confirmed) {
          outcome = 'VERIFICATION_FAILED';
        } else {
          outcome = await applyPayment(tx, input.payment.charge, verification.value);
        }
      } else {
        outcome = await applyPaymentDeletion(tx, input.payment.charge);
      }
    } catch (error) {
      await tx.asaasEvent.update({
        where: { id: event.id },
        data: { processedAt: new Date(), outcome: 'ERROR' },
      });
      throw error;
    }

    await tx.asaasEvent.update({
      where: { id: event.id },
      data: { processedAt: new Date(), outcome },
    });
    return { outcome };
  });
}
