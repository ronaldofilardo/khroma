import { z } from 'zod';

/**
 * Entradas do motor financeiro (Sprints E e F).
 * Mensagens em pt-BR; regras de ciclo, taxa e acesso no domínio.
 */

const periodSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Período inválido: use AAAA-MM (ex.: 2026-11).');

export const generateConsumerChargeInputSchema = z.object({
  consumerAccountId: z.string().uuid('ID de conta inválido.'),
  period: periodSchema,
});

export const generateBatchConsumerChargesInputSchema = z.object({
  period: periodSchema,
});

export const chargeIdInputSchema = z.object({
  chargeId: z.string().uuid('ID de cobrança inválido.'),
});

/** Confirmação do SUPORTE na Etapa 4 do fluxo manual da 1ª licença. */
export const confirmActivationInputSchema = z.object({
  chargeId: z.string().uuid('ID de cobrança inválido.'),
  reason: z
    .string()
    .trim()
    .min(10, 'O motivo deve ter pelo menos 10 caracteres.')
    .max(500, 'O motivo deve ter no máximo 500 caracteres.'),
  locationBypassReason: z
    .string()
    .trim()
    .min(10, 'O motivo da exceção deve ter pelo menos 10 caracteres.')
    .max(500, 'O motivo da exceção deve ter no máximo 500 caracteres.')
    .optional(),
});

export const generateClosingReportInputSchema = z.object({
  period: periodSchema,
  integratorOrganizationId: z.string().uuid('ID do integrador inválido.'),
});

export const reportIdInputSchema = z.object({
  reportId: z.string().uuid('ID de relatório inválido.'),
});

/**
 * Contrato do webhook Asaas (idempotência por eventId). Quando a integração
 * real entrar (Q-02), o adaptador mapeia o payload do Asaas para este formato.
 */
export const asaasEventInputSchema = z.object({
  eventId: z.string().trim().min(6, 'eventId inválido.').max(80),
  type: z.enum(['PAYMENT_RECEIVED', 'PAYMENT_DELETED']),
  payment: z.object({
    charge: z.string().trim().min(1, 'Identificador da cobrança ausente.').max(80),
    status: z.string().trim().max(40).optional(),
    value: z.number().nonnegative().optional(),
  }),
});
