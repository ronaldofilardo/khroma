import type { TenantTransaction } from '@/server/tenant-transaction';
import { resolveComodatoHeaderStatus } from '@/modules/billing/domain/comodato-workflow-rules';
import { syncComodatoElapsedOnInventory } from './comodato-inventory-sync';

async function findLinkedInstallmentIds(tx: TenantTransaction, chargeId: string): Promise<string[]> {
  if (typeof tx.chargeItem?.findMany !== 'function' || typeof tx.comodatoInstallment?.findMany !== 'function') return [];
  const lines = await tx.chargeItem.findMany({
    where: { chargeId, type: 'COMODATO', comodatoInstallmentId: { not: null }, deletedAt: null },
    select: { comodatoInstallmentId: true },
  });
  if (!Array.isArray(lines) || lines.length === 0) return [];
  return [...new Set(lines.map((line) => line.comodatoInstallmentId).filter((id): id is string => Boolean(id)))];
}

async function syncComodatoHeaders(
  tx: TenantTransaction,
  comodatoChargeIds: readonly string[],
  extraData: Record<string, unknown>,
): Promise<void> {
  if (comodatoChargeIds.length === 0) return;
  const allInst = await tx.comodatoInstallment.findMany({
    where: { comodatoChargeId: { in: [...comodatoChargeIds] } },
    select: { comodatoChargeId: true, status: true },
  });
  const statusesByCharge = new Map<string, (typeof allInst)[number]['status'][]>();
  for (const entry of Array.isArray(allInst) ? allInst : []) {
    const list = statusesByCharge.get(entry.comodatoChargeId) ?? [];
    list.push(entry.status);
    statusesByCharge.set(entry.comodatoChargeId, list);
  }
  for (const comodatoChargeId of comodatoChargeIds) {
    const status = resolveComodatoHeaderStatus(statusesByCharge.get(comodatoChargeId) ?? []);
    await tx.comodatoCharge.update({ where: { id: comodatoChargeId }, data: { status, ...extraData } });
    await syncComodatoElapsedOnInventory(tx, comodatoChargeId);
  }
}

export async function syncComodatoOnSendBoletoInTx(
  tx: TenantTransaction,
  input: { readonly chargeId: string; readonly now: Date; readonly dueDate: Date; readonly boletoReference: string | null },
): Promise<void> {
  const instIds = await findLinkedInstallmentIds(tx, input.chargeId);
  if (instIds.length === 0) return;
  await tx.comodatoInstallment.updateMany({
    where: { id: { in: instIds }, status: { in: ['EMITIDA', 'VENCIDA'] }, boletoSentAt: null },
    data: { boletoSentAt: input.now, boletoReference: input.boletoReference, dueDate: input.dueDate },
  });
}

export async function syncComodatoOnReportPaymentInTx(tx: TenantTransaction, input: { readonly chargeId: string; readonly now: Date }): Promise<void> {
  const instIds = await findLinkedInstallmentIds(tx, input.chargeId);
  if (instIds.length === 0) return;
  await tx.comodatoInstallment.updateMany({
    where: { id: { in: instIds }, status: { in: ['EMITIDA', 'VENCIDA'] }, integratorReportedPaidAt: null },
    data: { integratorReportedPaidAt: input.now },
  });
}

export async function confirmComodatoInstallmentsForChargeInTx(
  tx: TenantTransaction,
  input: { readonly chargeId: string; readonly now: Date; readonly reason: string; readonly actorUserId: string },
): Promise<void> {
  const instIds = await findLinkedInstallmentIds(tx, input.chargeId);
  if (instIds.length === 0) return;
  const rows = await tx.comodatoInstallment.findMany({
    where: { id: { in: instIds }, status: { notIn: ['PAGA', 'CANCELADA'] } },
    select: { id: true, comodatoChargeId: true },
  });
  if (!Array.isArray(rows) || rows.length === 0) return;
  await tx.comodatoInstallment.updateMany({ where: { id: { in: rows.map((row) => row.id) } }, data: { status: 'PAGA', paidAt: input.now } });
  const comodatoChargeIds = [...new Set(rows.map((row) => row.comodatoChargeId))];
  await syncComodatoHeaders(tx, comodatoChargeIds, { confirmedBy: 'SUPORTE_MANUAL', confirmationReason: input.reason, updatedBy: input.actorUserId });
}

export async function cancelComodatoDraftsForActivationChargeInTx(tx: TenantTransaction, chargeId: string): Promise<void> {
  if (typeof tx.comodatoCharge?.findMany !== 'function') return;
  const openCharges = await tx.comodatoCharge.findMany({ where: { activationChargeId: chargeId, status: 'EMITIDA', deletedAt: null }, select: { id: true } });
  if (!Array.isArray(openCharges) || openCharges.length === 0) return;
  const ids = openCharges.map((entry) => entry.id);
  await tx.comodatoCharge.updateMany({ where: { id: { in: ids } }, data: { status: 'CANCELADA' } });
  if (typeof tx.comodatoInstallment?.updateMany === 'function') {
    await tx.comodatoInstallment.updateMany({ where: { comodatoChargeId: { in: ids }, status: { not: 'PAGA' } }, data: { status: 'CANCELADA' } });
  }
  if (typeof tx.comodatoChargeInventory?.deleteMany === 'function') {
    await tx.comodatoChargeInventory.deleteMany({ where: { comodatoChargeId: { in: ids } } });
  }
}

export async function refundComodatoForActivationChargeInTx(tx: TenantTransaction, chargeId: string): Promise<void> {
  const instIds = await findLinkedInstallmentIds(tx, chargeId);
  if (instIds.length === 0) return;
  const paidRows = await tx.comodatoInstallment.findMany({ where: { id: { in: instIds }, status: 'PAGA' }, select: { id: true, comodatoChargeId: true } });
  if (!Array.isArray(paidRows) || paidRows.length === 0) return;
  await tx.comodatoInstallment.updateMany({ where: { id: { in: paidRows.map((row) => row.id) } }, data: { status: 'ESTORNADA', paidAt: null } });
  await syncComodatoHeaders(tx, [...new Set(paidRows.map((row) => row.comodatoChargeId))], {});
}
