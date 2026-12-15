import { z } from 'zod';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { endOfDay, startOfDay } from '@/modules/billing/domain/billing-date-utils';
import { emitComodatoChargeInTx } from './comodato-charge-service';
import { reserveComodatoSerialsInTx } from './comodato-serial-reservation-service';
import type { Session } from '@/server/session';

const requestComodatoBoletoSchema = z.object({
  requestId: z.string().uuid('ID de pedido inválido.'),
  dueDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Vencimento inválido: use AAAA-MM-DD.'),
  reference: z.string().trim().max(120).optional(),
  serialNumbers: z.array(z.string().trim().min(1)).optional(),
});

/**
 * Emite (se ainda não existir) o ComodatoCharge do pedido raiz, pré-reserva os
 * S/Ns selecionados e envia o boleto da 1ª parcela ao Integrador.
 */
export async function emitAndSendComodatoBoletoForRequest(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'billing:comodato:send-boleto');
  const parsed = requestComodatoBoletoSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para enviar boleto do pedido.', parsed.error.flatten().fieldErrors);
  }

  return executeTenantTransaction(session, 'billing:comodato:send-boleto', async (tx) => {
    const now = new Date();
    const dueDate = new Date(
      Date.UTC(Number(parsed.data.dueDate.slice(0, 4)), Number(parsed.data.dueDate.slice(5, 7)) - 1, Number(parsed.data.dueDate.slice(8, 10))),
    );
    if (startOfDay(dueDate).getTime() < startOfDay(now).getTime()) {
      throw new ValidationError('Vencimento não pode ser anterior a hoje.');
    }

    const req = await tx.equipmentRequest.findUnique({
      where: { id: parsed.data.requestId },
      select: {
        id: true, originRequestId: true, requesterOrgId: true, productId: true, quantity: true,
        requesterOrg: { select: { isDistributor: true, managerId: true } },
        originRequest: {
          select: {
            id: true, requesterOrgId: true, productId: true, quantity: true,
            requesterOrg: { select: { isDistributor: true, managerId: true } },
          },
        },
      },
    });
    if (!req) throw new NotFoundError('Solicitação de equipamento não encontrada.');

    const target = req.originRequest ?? req;
    if (target.requesterOrg.isDistributor) {
      throw new ConflictError('Reposição própria de Gestor Distribuidor não gera boleto de comodato.');
    }

    const chargeId = await emitComodatoChargeInTx(tx, {
      payerOrgId: target.requesterOrgId,
      managerId: target.requesterOrg.managerId ?? (req.originRequest ? req.requesterOrgId : null),
      equipmentRequestId: target.id,
      productId: target.productId,
      quantity: target.quantity,
      actorId: session.userId,
      now,
    });
    if (!chargeId) {
      throw new ValidationError(
        'Não foi possível gerar o boleto: cadastre o Preço do Equipamento no catálogo do SUPORTE para este produto.',
      );
    }

    const first = await tx.comodatoInstallment.findFirst({
      where: { comodatoChargeId: chargeId, installmentNumber: 1 },
      select: { id: true, status: true, boletoSentAt: true, organizationId: true },
    });
    if (!first) throw new NotFoundError('1ª parcela do comodato não encontrada.');
    if (first.status === 'PAGA') throw new ConflictError('A 1ª parcela deste comodato já está paga.');

    const reservedSerials =
      parsed.data.serialNumbers && parsed.data.serialNumbers.length > 0
        ? await reserveComodatoSerialsInTx(tx, {
            comodatoChargeId: chargeId,
            productId: target.productId,
            quantity: target.quantity,
            serialNumbers: parsed.data.serialNumbers,
            actorScope: session.scope,
            actorOrgId: session.organizationId,
          })
        : [];

    const vencimento = endOfDay(dueDate);
    const boletoReference = parsed.data.reference || null;
    if (first.boletoSentAt === null) {
      await tx.comodatoInstallment.update({
        where: { id: first.id },
        data: { boletoSentAt: now, boletoReference, dueDate: vencimento },
      });
    }

    await recordAudit(tx, session.userId, first.organizationId, {
      action: 'SEND_COMODATO_BOLETO_FROM_REQUEST',
      entityType: 'ComodatoInstallment',
      entityId: first.id,
      after: { requestId: target.id, boletoReference, dueDate: vencimento, reservedSerials },
    });
    return { chargeId, installmentId: first.id, dueDate: vencimento, reservedSerials };
  });
}
