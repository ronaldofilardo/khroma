import type { Prisma } from '@prisma/client';

/**
 * Sincroniza `EquipmentInventory.comodatoMonthsElapsed` com o número real de
 * parcelas `PAGA` do comodato em todos os S/Ns `ACTIVE` vinculados.
 */
export async function syncComodatoElapsedOnInventory(
  tx: Prisma.TransactionClient,
  comodatoChargeId: string,
): Promise<number> {
  if (typeof tx.comodatoChargeInventory?.findMany !== 'function') return 0;

  const [paidCount, links] = await Promise.all([
    tx.comodatoInstallment.count({ where: { comodatoChargeId, status: 'PAGA' } }),
    tx.comodatoChargeInventory.findMany({
      where: { comodatoChargeId, status: 'ACTIVE' },
      select: { inventoryId: true },
    }),
  ]);
  if (links.length === 0) return paidCount;

  await tx.equipmentInventory.updateMany({
    where: { id: { in: links.map((link) => link.inventoryId) } },
    data: { comodatoMonthsElapsed: paidCount },
  });
  return paidCount;
}

/**
 * Promove S/Ns pré-reservados (`RESERVED`) para `ACTIVE` (e vincula S/Ns
 * despachados) ao liberar o equipamento, já inicializando `comodatoMonthsElapsed`.
 */
export async function activateComodatoLinksOnDispatch(
  tx: Prisma.TransactionClient,
  input: {
    readonly requestId?: string | null;
    readonly originRequestId?: string | null;
    readonly inventoryIds: readonly string[];
  },
): Promise<void> {
  if (typeof tx.comodatoChargeInventory?.upsert !== 'function') return;
  const targetRequestId = input.originRequestId ?? input.requestId ?? null;
  if (!targetRequestId || input.inventoryIds.length === 0) return;

  const charge = await tx.comodatoCharge.findFirst({
    where: { equipmentRequestId: targetRequestId, status: { not: 'CANCELADA' }, deletedAt: null },
    select: { id: true },
  });
  if (!charge) return;

  for (const inventoryId of input.inventoryIds) {
    await tx.comodatoChargeInventory.upsert({
      where: { comodatoChargeId_inventoryId: { comodatoChargeId: charge.id, inventoryId } },
      create: { comodatoChargeId: charge.id, inventoryId, status: 'ACTIVE' },
      update: { status: 'ACTIVE', replacedAt: null },
    });
  }
  await syncComodatoElapsedOnInventory(tx, charge.id);
}

/** Transfere o vínculo `ACTIVE` de comodato para o novo S/N durante troca por RMA. */
export async function transferComodatoLinksOnRma(
  tx: Prisma.TransactionClient,
  input: { readonly oldInventoryId: string; readonly newInventoryId: string; readonly now: Date },
): Promise<void> {
  if (typeof tx.comodatoChargeInventory?.findMany !== 'function') return;

  const activeLinks = await tx.comodatoChargeInventory.findMany({
    where: { inventoryId: input.oldInventoryId, status: 'ACTIVE' },
    select: { id: true, comodatoChargeId: true },
  });
  if (activeLinks.length === 0) return;

  await tx.comodatoChargeInventory.updateMany({
    where: { id: { in: activeLinks.map((link) => link.id) } },
    data: { status: 'REPLACED_RMA', replacedAt: input.now },
  });

  for (const link of activeLinks) {
    await tx.comodatoChargeInventory.upsert({
      where: {
        comodatoChargeId_inventoryId: {
          comodatoChargeId: link.comodatoChargeId,
          inventoryId: input.newInventoryId,
        },
      },
      create: { comodatoChargeId: link.comodatoChargeId, inventoryId: input.newInventoryId, status: 'ACTIVE' },
      update: { status: 'ACTIVE', replacedAt: null },
    });
    await syncComodatoElapsedOnInventory(tx, link.comodatoChargeId);
  }
}
