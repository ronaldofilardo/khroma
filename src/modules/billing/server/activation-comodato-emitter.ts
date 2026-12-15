import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { toNumber } from '@/modules/billing/server/amount';
import { sumAmounts } from '@/modules/billing/domain/billing-rules';
import { emitComodatoChargeInTx } from './comodato-charge-service';
import { findEligibleComodatoHardwaresInTx, type EligibleComodatoHardware } from './activation-comodato-hardware';

async function loadExistingLinkedComodatoCharges(tx: TenantTransaction, activationChargeId: string) {
  const rows = await tx.comodatoCharge.findMany({
    where: { activationChargeId, status: { not: 'CANCELADA' }, deletedAt: null },
    select: {
      id: true, contractItemId: true, productId: true, status: true, product: { select: { code: true } },
      installments: {
        where: { installmentNumber: 1, status: { not: 'CANCELADA' } },
        select: { id: true, totalInstallments: true, amount: true, status: true, boletoSentAt: true },
      },
    },
  });
  return Array.isArray(rows) ? rows : [];
}

async function pruneStaleDraftComodatos(
  tx: TenantTransaction,
  chargeId: string,
  eligibleByAssetId: ReadonlyMap<string, EligibleComodatoHardware>,
): Promise<boolean> {
  const existingLinked = await loadExistingLinkedComodatoCharges(tx, chargeId);
  let removed = false;
  for (const linked of existingLinked) {
    const inst1 = linked.installments[0];
    const stillNeeded = linked.contractItemId ? eligibleByAssetId.has(linked.contractItemId) : false;
    if (stillNeeded || !inst1 || linked.status !== 'EMITIDA' || inst1.status === 'PAGA' || inst1.boletoSentAt !== null) {
      continue;
    }
    await tx.comodatoCharge.update({ where: { id: linked.id }, data: { status: 'CANCELADA' } });
    if (typeof tx.comodatoInstallment?.updateMany === 'function') {
      await tx.comodatoInstallment.updateMany({ where: { comodatoChargeId: linked.id, status: { not: 'PAGA' } }, data: { status: 'CANCELADA' } });
    }
    if (typeof tx.comodatoChargeInventory?.deleteMany === 'function') {
      await tx.comodatoChargeInventory.deleteMany({ where: { comodatoChargeId: linked.id } });
    }
    await tx.chargeItem.deleteMany({ where: { chargeId, comodatoInstallmentId: inst1.id } });
    removed = true;
  }
  return removed;
}

async function appendMissingComodatoLines(
  tx: TenantTransaction,
  organizationId: string,
  chargeId: string,
  eligibleByAssetId: ReadonlyMap<string, EligibleComodatoHardware>,
): Promise<boolean> {
  const activeLinked = await loadExistingLinkedComodatoCharges(tx, chargeId);
  const existingLines = await tx.chargeItem.findMany({
    where: { chargeId, type: 'COMODATO', deletedAt: null },
    select: { id: true, comodatoInstallmentId: true },
  });
  const lineIds = (Array.isArray(existingLines) ? existingLines : []).map((line) => line.comodatoInstallmentId).filter((id): id is string => Boolean(id));
  const lineByInstId = new Set(lineIds);

  let added = false;
  for (const linked of activeLinked) {
    const inst1 = linked.installments[0];
    if (!inst1 || lineByInstId.has(inst1.id)) continue;
    const hw = linked.contractItemId ? eligibleByAssetId.get(linked.contractItemId) : undefined;
    const label = hw ? `${hw.productCode} (${hw.serialNumber})` : linked.product.code;
    await tx.chargeItem.create({
      data: {
        chargeId, organizationId, type: 'COMODATO', contractItemId: linked.contractItemId, productId: linked.productId,
        comodatoInstallmentId: inst1.id, description: `Comodato ${label} — Parcela 1/${inst1.totalInstallments}`.slice(0, 200),
        quantity: 1, amount: inst1.amount,
      },
    });
    added = true;
  }
  return added;
}

/** Sincroniza comodatos (1ª parcela) e linhas `ChargeItemType.COMODATO` da ativação. */
export async function syncActivationComodatoForChargeInTx(
  tx: TenantTransaction,
  input: { readonly session: Session; readonly chargeId: string; readonly consumerAccountId: string; readonly serviceContractItemIds: readonly string[]; readonly now: Date },
): Promise<{ readonly changed: boolean; readonly totalAmount: number | null }> {
  if (typeof tx.comodatoCharge?.findMany !== 'function' || typeof tx.chargeItem?.findMany !== 'function') {
    return { changed: false, totalAmount: null };
  }
  const eligible = await findEligibleComodatoHardwaresInTx(tx, {
    organizationId: input.session.organizationId, consumerAccountId: input.consumerAccountId, serviceContractItemIds: input.serviceContractItemIds,
  });
  const eligibleByAssetId = new Map(eligible.map((entry) => [entry.contractItemId, entry]));
  const removed = await pruneStaleDraftComodatos(tx, input.chargeId, eligibleByAssetId);

  for (const hw of eligible) {
    await emitComodatoChargeInTx(tx, {
      payerOrgId: input.session.organizationId, consumerAccountId: input.consumerAccountId, contractItemId: hw.contractItemId,
      activationChargeId: input.chargeId, inventoryId: hw.inventoryId, productId: hw.productId, quantity: 1, actorId: input.session.userId, now: input.now,
    });
  }

  const added = await appendMissingComodatoLines(tx, input.session.organizationId, input.chargeId, eligibleByAssetId);
  if (!removed && !added) return { changed: false, totalAmount: null };

  const allLines = await tx.chargeItem.findMany({ where: { chargeId: input.chargeId, deletedAt: null }, select: { amount: true } });
  const totalAmount = sumAmounts((Array.isArray(allLines) ? allLines : []).map((line) => toNumber(line.amount)));
  await tx.charge.update({ where: { id: input.chargeId, organizationId: input.session.organizationId }, data: { totalAmount } });
  return { changed: true, totalAmount };
}
