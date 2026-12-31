import type { TenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { resolveComodatoHeaderStatus } from '@/modules/billing/domain/comodato-workflow-rules';
import { checkPaidAmountMismatch } from './asaas-amount-guard';
import { syncComodatoElapsedOnInventory } from './comodato-inventory-sync';
import { activateStandaloneComodatoHardware } from './comodato-hardware-activation-service';
import { emitXeqmateSignalsForItems } from '@/modules/equipment/server/xeqmate-signal-emitter';

type WebhookStatus = 'PROCESSED' | 'IGNORED' | 'NOT_FOUND' | 'AMOUNT_MISMATCH';

export async function applyComodatoInstallmentPayment(
  tx: TenantTransaction,
  asaasChargeId: string,
  paidValue?: number,
): Promise<WebhookStatus> {
  if (typeof tx.comodatoInstallment?.findUnique !== 'function') return 'NOT_FOUND';
  const installment = await tx.comodatoInstallment.findUnique({
    where: { asaasChargeId },
    include: { comodatoCharge: { include: { installments: { select: { id: true, status: true } } } } },
  });
  if (!installment) return 'NOT_FOUND';
  if (installment.status !== 'EMITIDA' && installment.status !== 'VENCIDA') return 'IGNORED';

  const mismatch = await checkPaidAmountMismatch(tx, {
    organizationId: installment.organizationId, entityType: 'ComodatoInstallment',
    entityId: installment.id, total: installment.amount, paidValue,
  });
  if (mismatch) return 'AMOUNT_MISMATCH';

  const now = new Date();
  await tx.comodatoInstallment.update({
    where: { id: installment.id, organizationId: installment.organizationId },
    data: { status: 'PAGA', paidAt: now },
  });

  const nextStatuses = installment.comodatoCharge.installments.map((entry) => (entry.id === installment.id ? 'PAGA' : entry.status));
  const headerStatus = resolveComodatoHeaderStatus(nextStatuses);
  await tx.comodatoCharge.update({
    where: { id: installment.comodatoChargeId, organizationId: installment.organizationId },
    data: { status: headerStatus, ...(headerStatus === 'PAGA' ? { confirmedBy: 'GATEWAY' } : {}) },
  });
  await syncComodatoElapsedOnInventory(tx, installment.comodatoChargeId);

  const linkedItemId = installment.comodatoCharge.contractItemId;
  const hardwareOutcome = installment.installmentNumber === 1
    ? await activateStandaloneComodatoHardware(tx, {
        organizationId: installment.organizationId, comodatoChargeId: installment.comodatoChargeId,
        contractItemId: linkedItemId, activationChargeId: installment.comodatoCharge.activationChargeId,
        confirmedBy: 'GATEWAY', confirmationReason: 'Quitação automática via webhook Asaas.', actorUserId: null, now,
      })
    : 'SKIPPED';
  if (linkedItemId && hardwareOutcome !== 'PENDING_LOCATION') {
    const canEmit = hardwareOutcome === 'ACTIVATED'
      || typeof tx.contractItem?.findFirst !== 'function'
      || (await tx.contractItem.findFirst({ where: { id: linkedItemId, status: 'LIGADO', activationStatus: 'ATIVO', deletedAt: null }, select: { id: true } })) !== null;
    if (canEmit) {
      await emitXeqmateSignalsForItems(tx, { contractItemIds: [linkedItemId], trigger: 'COMODATO_PAID', authorized: true, status: 'ACTIVE', reason: 'Parcela de comodato quitada via webhook Asaas.' });
    }
  }

  await recordAudit(tx, null, installment.organizationId, {
    action: 'QUIT_COMODATO_INSTALLMENT', entityType: 'ComodatoInstallment', entityId: installment.id,
    before: { status: installment.status }, after: { status: 'PAGA', headerStatus, paidAt: now },
  });
  return 'PROCESSED';
}

export async function applyComodatoInstallmentRefund(tx: TenantTransaction, asaasChargeId: string): Promise<WebhookStatus> {
  if (typeof tx.comodatoInstallment?.findUnique !== 'function') return 'NOT_FOUND';
  const installment = await tx.comodatoInstallment.findUnique({
    where: { asaasChargeId },
    include: { comodatoCharge: { include: { installments: { select: { id: true, status: true } } } } },
  });
  if (!installment) return 'NOT_FOUND';
  if (installment.status !== 'PAGA') return 'IGNORED';

  await tx.comodatoInstallment.update({
    where: { id: installment.id, organizationId: installment.organizationId },
    data: { status: 'ESTORNADA', paidAt: null },
  });
  const nextStatuses = installment.comodatoCharge.installments.map((entry) => (entry.id === installment.id ? 'ESTORNADA' : entry.status));
  const headerStatus = resolveComodatoHeaderStatus(nextStatuses);
  await tx.comodatoCharge.update({
    where: { id: installment.comodatoChargeId, organizationId: installment.organizationId },
    data: { status: headerStatus },
  });
  await syncComodatoElapsedOnInventory(tx, installment.comodatoChargeId);

  const refundedItemId = installment.comodatoCharge.contractItemId;
  if (installment.installmentNumber === 1 && refundedItemId && typeof tx.contractItem?.updateMany === 'function') {
    await tx.contractItem.updateMany({
      where: { id: refundedItemId, organizationId: installment.organizationId, activationStatus: 'ATIVO', deletedAt: null },
      data: { activationStatus: 'BLOQUEADO', paymentConfirmedAt: null },
    });
    await emitXeqmateSignalsForItems(tx, { contractItemIds: [refundedItemId], trigger: 'SERVICE_REVOKED', authorized: false, status: 'SERVICE_REVOKED', reason: 'Parcela de comodato estornada via Asaas.' });
  }

  await recordAudit(tx, null, installment.organizationId, {
    action: 'REFUND_COMODATO_INSTALLMENT', entityType: 'ComodatoInstallment', entityId: installment.id,
    before: { status: 'PAGA' }, after: { status: 'ESTORNADA', headerStatus },
  });
  return 'PROCESSED';
}
