import { z } from 'zod';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { canConfirmComodatoPayment } from '@/modules/billing/domain/comodato-manual-workflow-rules';
import { syncComodatoElapsedOnInventory } from './comodato-inventory-sync';
import { activateStandaloneComodatoHardware } from './comodato-hardware-activation-service';
import { emitXeqmateSignalsForItems } from '@/modules/equipment/server/xeqmate-signal-emitter';
import { notifyComodatoPaymentConfirmed } from './billing-comodato-notifications';
import { lockComodatoChargeForUpdate, recomputeComodatoHeaderStatus } from './comodato-lock';
import type { Session } from '@/server/session';

const confirmComodatoInputSchema = z.object({
  installmentId: z.string().uuid('ID de parcela de comodato inválido.'),
  reason: z.string().trim().min(5, 'Informe o motivo da confirmação (mínimo 5 caracteres).').max(500),
});

/** Etapa 4 do comodato: somente o SUPORTE confirma a 1ª parcela para liberar o equipamento. */
export async function confirmComodatoPayment(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'billing:comodato:confirm');
  if (session.role !== 'SUPORTE') throw new ForbiddenError('Acesso exclusivo do SUPORTE.');

  const parsed = confirmComodatoInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para confirmação de comodato.', parsed.error.flatten().fieldErrors);
  }

  return executeTenantTransaction(session, 'billing:comodato:confirm', async (tx) => {
    const installment = await tx.comodatoInstallment.findUnique({
      where: { id: parsed.data.installmentId },
      include: { comodatoCharge: { include: { installments: { select: { id: true, status: true } } } } },
    });
    if (installment === null) throw new NotFoundError('Parcela de comodato não encontrada.');
    if (installment.installmentNumber === 1 && installment.comodatoCharge.activationChargeId) {
      throw new ConflictError('Confirme a 1ª parcela pela ativação da 1ª licença no Faturamento.');
    }
    if (!canConfirmComodatoPayment(installment)) throw new ConflictError(resolveConfirmBlockReason(installment));

    await lockComodatoChargeForUpdate(tx, installment.comodatoChargeId);
    const now = new Date();
    const updated = await tx.comodatoInstallment.updateMany({
      where: { id: installment.id, status: { in: ['EMITIDA', 'VENCIDA'] } },
      data: { status: 'PAGA', paidAt: now },
    });
    if (updated.count === 0) throw new ConflictError('Esta parcela de comodato já foi confirmada.');

    const fallback = installment.comodatoCharge.installments.map((entry) => (entry.id === installment.id ? 'PAGA' : entry.status));
    const nextHeaderStatus = await recomputeComodatoHeaderStatus(tx, installment.comodatoChargeId, fallback);

    await tx.comodatoCharge.update({
      where: { id: installment.comodatoChargeId, organizationId: installment.organizationId },
      data: { status: nextHeaderStatus, confirmedBy: 'SUPORTE_MANUAL', confirmationReason: parsed.data.reason, updatedBy: session.userId },
    });
    await syncComodatoElapsedOnInventory(tx, installment.comodatoChargeId);

    const linkedItemId = installment.comodatoCharge.contractItemId;
    const hardwareOutcome = installment.installmentNumber === 1
      ? await activateStandaloneComodatoHardware(tx, {
          organizationId: installment.organizationId, comodatoChargeId: installment.comodatoChargeId,
          contractItemId: linkedItemId, activationChargeId: installment.comodatoCharge.activationChargeId,
          confirmedBy: 'SUPORTE_MANUAL', confirmationReason: parsed.data.reason, actorUserId: session.userId, now,
        })
      : 'SKIPPED';
    if (linkedItemId && hardwareOutcome !== 'PENDING_LOCATION') {
      const canEmit = hardwareOutcome === 'ACTIVATED'
        || typeof tx.contractItem?.findFirst !== 'function'
        || (await tx.contractItem.findFirst({ where: { id: linkedItemId, status: 'LIGADO', activationStatus: 'ATIVO', deletedAt: null }, select: { id: true } })) !== null;
      if (canEmit) {
        await emitXeqmateSignalsForItems(tx, { contractItemIds: [linkedItemId], trigger: 'COMODATO_PAID', authorized: true, status: 'ACTIVE', reason: 'Parcela de comodato confirmada pelo SUPORTE.' });
      }
    }

    await recordAudit(tx, session.userId, installment.organizationId, {
      action: 'CONFIRM_COMODATO_PAYMENT_MANUAL', entityType: 'ComodatoInstallment', entityId: installment.id,
      before: { status: installment.status },
      after: { status: 'PAGA', headerStatus: nextHeaderStatus, confirmedBy: 'SUPORTE_MANUAL', reason: parsed.data.reason },
    });
    await notifyComodatoPaymentConfirmed(tx, { installmentId: installment.id, organizationId: installment.organizationId, actorId: session.userId });
    return { installmentId: installment.id, comodatoChargeId: installment.comodatoChargeId, headerStatus: nextHeaderStatus };
  });
}

function resolveConfirmBlockReason(installment: {
  readonly status: string;
  readonly boletoSentAt: Date | null;
  readonly integratorReportedPaidAt: Date | null;
}): string {
  if (installment.status === 'PAGA') return 'Esta parcela de comodato já foi confirmada.';
  if (installment.boletoSentAt === null) return 'Envie o boleto do equipamento antes de confirmar.';
  if (installment.integratorReportedPaidAt === null) return 'Aguardando o integrador informar o pagamento do boleto do equipamento.';
  return 'Parcela fora da etapa de confirmação.';
}
