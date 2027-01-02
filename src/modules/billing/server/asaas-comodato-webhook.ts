import type { TenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { checkPaidAmountMismatch } from './asaas-amount-guard';
import { syncComodatoElapsedOnInventory } from './comodato-inventory-sync';
import { emitXeqmateSignalsForItems } from '@/modules/equipment/server/xeqmate-signal-emitter';
import {
  finalizePaidComodatoHardwareEffects,
  lockComodatoChargeForUpdate,
  recomputeComodatoHeaderStatus,
} from './comodato-lock';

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

  await lockComodatoChargeForUpdate(tx, installment.comodatoChargeId);
  const now = new Date();
  const updated = await tx.comodatoInstallment.updateMany({
    where: { id: installment.id, organizationId: installment.organizationId, status: { in: ['EMITIDA', 'VENCIDA'] } },
    data: { status: 'PAGA', paidAt: now },
  });
  if (updated.count === 0) return 'IGNORED';

  const fallback = installment.comodatoCharge.installments.map((entry) => (entry.id === installment.id ? 'PAGA' : entry.status));
  const headerStatus = await recomputeComodatoHeaderStatus(tx, installment.comodatoChargeId, fallback);
  await tx.comodatoCharge.update({
    where: { id: installment.comodatoChargeId, organizationId: installment.organizationId },
    data: { status: headerStatus, ...(headerStatus === 'PAGA' ? { confirmedBy: 'GATEWAY' } : {}) },
  });
  await syncComodatoElapsedOnInventory(tx, installment.comodatoChargeId);
  await finalizePaidComodatoHardwareEffects(tx, {
    organizationId: installment.organizationId,
    comodatoChargeId: installment.comodatoChargeId,
    contractItemId: installment.comodatoCharge.contractItemId,
    activationChargeId: installment.comodatoCharge.activationChargeId,
    installmentNumber: installment.installmentNumber,
    confirmedBy: 'GATEWAY',
    confirmationReason: 'Quitação automática via webhook Asaas.',
    actorUserId: null,
    signalReason: 'Parcela de comodato quitada via webhook Asaas.',
    now,
  });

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

  await lockComodatoChargeForUpdate(tx, installment.comodatoChargeId);
  const updated = await tx.comodatoInstallment.updateMany({
    where: { id: installment.id, organizationId: installment.organizationId, status: 'PAGA' },
    data: { status: 'ESTORNADA', paidAt: null },
  });
  if (updated.count === 0) return 'IGNORED';

  const fallback = installment.comodatoCharge.installments.map((entry) => (entry.id === installment.id ? 'ESTORNADA' : entry.status));
  const headerStatus = await recomputeComodatoHeaderStatus(tx, installment.comodatoChargeId, fallback);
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
