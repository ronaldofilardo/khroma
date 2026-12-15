import type { Prisma } from '@prisma/client';

/**
 * Busca `ComodatoCharge` ativo (não cancelado) para evitar duplicidade por
 * unidade física (`inventoryId`), ativo (`contractItemId`) ou solicitação (R-47).
 */
export async function findExistingActiveComodato(
  tx: Prisma.TransactionClient,
  input: {
    readonly inventoryId?: string | null;
    readonly contractItemId?: string | null;
    readonly equipmentRequestId?: string | null;
  },
): Promise<string | null> {
  if (input.inventoryId && typeof tx.comodatoChargeInventory?.findFirst === 'function') {
    const byInventory = await tx.comodatoChargeInventory.findFirst({
      where: {
        inventoryId: input.inventoryId,
        status: { in: ['ACTIVE', 'RESERVED'] },
        comodatoCharge: { status: { not: 'CANCELADA' }, deletedAt: null },
      },
      select: { comodatoChargeId: true },
    });
    if (byInventory) return byInventory.comodatoChargeId;
  }
  if (typeof tx.comodatoCharge?.findFirst !== 'function') return null;
  if (input.contractItemId) {
    const byAsset = await tx.comodatoCharge.findFirst({
      where: { contractItemId: input.contractItemId, status: { not: 'CANCELADA' }, deletedAt: null },
      select: { id: true },
    });
    if (byAsset) return byAsset.id;
  }
  if (!input.equipmentRequestId) return null;
  const byReq = await tx.comodatoCharge.findFirst({
    where: { equipmentRequestId: input.equipmentRequestId, status: { not: 'CANCELADA' }, deletedAt: null },
    select: { id: true },
  });
  return byReq?.id ?? null;
}
