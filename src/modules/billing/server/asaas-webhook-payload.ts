import { z } from 'zod';
import { ValidationError } from '@/server/errors';
import { GLOBAL_ASAAS_WEBHOOK_EVENTS } from '@/modules/billing/domain/asaas-status-rules';

const globalAsaasWebhookSchema = z.object({
  id: z.string().trim().min(6, 'id de evento inválido.').max(80),
  event: z.enum(GLOBAL_ASAAS_WEBHOOK_EVENTS),
  payment: z.object({
    id: z.string().trim().min(1, 'Identificador da cobrança ausente.').max(80),
    status: z.string().trim().max(40).optional(),
    value: z.number().nonnegative().optional(),
    deleted: z.boolean().optional(),
  }),
});

export type NormalizedGlobalAsaasEvent = {
  readonly eventId: string;
  readonly eventType: (typeof GLOBAL_ASAAS_WEBHOOK_EVENTS)[number];
  readonly paymentId: string;
  readonly status?: string;
  readonly value?: number;
  readonly deleted?: boolean;
};

export function parseGlobalAsaasWebhookPayload(rawInput: unknown): NormalizedGlobalAsaasEvent {
  const parsed = globalAsaasWebhookSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Payload de webhook inválido.', parsed.error.flatten().fieldErrors);
  }
  const { id, event, payment } = parsed.data;
  return {
    eventId: id,
    eventType: event,
    paymentId: payment.id,
    status: payment.status,
    value: payment.value,
    deleted: payment.deleted,
  };
}
