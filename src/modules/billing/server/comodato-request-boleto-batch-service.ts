import { z } from 'zod';
import { assertAuthorized } from '@/server/authorize';
import { ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import { emitAndSendComodatoBoletoForRequest } from './comodato-request-boleto-service';

const batchComodatoEntrySchema = z.object({
  requestId: z.string().uuid('ID de pedido inválido.'),
  serialNumbers: z.array(z.string().trim().min(1)).min(1, 'Selecione ao menos um S/N por pedido.'),
});

const batchComodatoBoletoSchema = z.object({
  entries: z.array(batchComodatoEntrySchema).min(1, 'Selecione ao menos um pedido para reservar e enviar boleto.'),
  dueDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Vencimento inválido: use AAAA-MM-DD.'),
  reference: z.string().trim().max(120).optional(),
});

export type BatchComodatoSuccess = {
  readonly requestId: string;
  readonly chargeId: string;
  readonly installmentId: string;
  readonly dueDate: Date;
  readonly reservedSerials: readonly string[];
};

export type BatchComodatoFailure = {
  readonly requestId: string;
  readonly reason: string;
};

export type BatchComodatoOutcome = {
  readonly succeeded: readonly BatchComodatoSuccess[];
  readonly failed: readonly BatchComodatoFailure[];
};

/**
 * Emite e envia o boleto da 1ª parcela de comodato em lote (com pré-reserva de S/N),
 * ordenando por `requestId` (R-47) e consolidando sucessos e falhas por pedido.
 */
export async function emitAndSendComodatoBoletoBatch(
  session: Session,
  rawInput: unknown,
): Promise<BatchComodatoOutcome> {
  assertAuthorized(session, 'billing:comodato:send-boleto');
  const parsed = batchComodatoBoletoSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para reserva e envio de boletos em lote.', parsed.error.flatten().fieldErrors);
  }

  const ordered = [...parsed.data.entries].sort((left, right) => left.requestId.localeCompare(right.requestId));
  const succeeded: BatchComodatoSuccess[] = [];
  const failed: BatchComodatoFailure[] = [];

  for (const entry of ordered) {
    try {
      const result = await emitAndSendComodatoBoletoForRequest(session, {
        requestId: entry.requestId,
        dueDate: parsed.data.dueDate,
        reference: parsed.data.reference,
        serialNumbers: entry.serialNumbers,
      });
      succeeded.push({
        requestId: entry.requestId,
        chargeId: result.chargeId,
        installmentId: result.installmentId,
        dueDate: result.dueDate,
        reservedSerials: result.reservedSerials,
      });
    } catch (error) {
      failed.push({
        requestId: entry.requestId,
        reason: error instanceof Error ? error.message : 'Erro ao enviar boleto de comodato.',
      });
    }
  }

  return { succeeded, failed };
}
