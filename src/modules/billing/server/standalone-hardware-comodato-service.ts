import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { emitComodatoChargeInTx } from './comodato-charge-service';

async function hasActiveLinkedService(
  tx: TenantTransaction,
  organizationId: string,
  consumerAccountId: string,
  hw: { readonly id: string; readonly equipmentKitId: string | null },
): Promise<boolean> {
  const orScope = hw.equipmentKitId
    ? [{ parentItemId: hw.id }, { equipmentKitId: hw.equipmentKitId }]
    : [{ parentItemId: hw.id }];
  const count = await tx.contractItem.count({
    where: {
      organizationId, consumerAccountId, status: 'LIGADO', deletedAt: null,
      product: { is: { isHardware: false } }, OR: orScope,
    },
  });
  return count > 0;
}

async function resolveInventoryId(
  tx: TenantTransaction,
  organizationId: string,
  serialNumber: string,
): Promise<string | null> {
  if (typeof tx.equipmentInventory?.findFirst !== 'function') return null;
  const inv = await tx.equipmentInventory.findFirst({
    where: { serialNumber: serialNumber.trim(), assignedOrgId: organizationId },
    select: { id: true },
  });
  return inv?.id ?? null;
}

/**
 * Emite ComodatoCharge avulso (sem activationChargeId) para hardware Khroma com comodato
 * que esteja LIGADO sem serviços filhos nem serviço compartilhado no mesmo kit.
 */
export async function ensureStandaloneHardwareComodatoInTx(
  tx: TenantTransaction,
  input: {
    readonly session: Session;
    readonly consumerAccountId: string;
    readonly assetIds?: readonly string[];
    readonly now: Date;
  },
): Promise<{ readonly emittedCount: number }> {
  if (typeof tx.contractItem?.findMany !== 'function' || typeof tx.comodatoCharge?.findFirst !== 'function') {
    return { emittedCount: 0 };
  }
  const hardwares = await tx.contractItem.findMany({
    where: {
      consumerAccountId: input.consumerAccountId, organizationId: input.session.organizationId,
      deletedAt: null, replacedByItemId: null, status: 'LIGADO', isThirdPartyHardware: false,
      serialNumber: { not: null },
      ...(input.assetIds && input.assetIds.length > 0 ? { id: { in: [...input.assetIds] } } : {}),
      product: { is: { isHardware: true, hasComodato: true, active: true, deletedAt: null } },
    },
    select: { id: true, productId: true, serialNumber: true, equipmentKitId: true },
  });
  if (!Array.isArray(hardwares) || hardwares.length === 0) return { emittedCount: 0 };

  let emittedCount = 0;
  for (const hw of hardwares) {
    if (!hw.productId || !hw.serialNumber) continue;
    if (await hasActiveLinkedService(tx, input.session.organizationId, input.consumerAccountId, hw)) continue;
    const inventoryId = await resolveInventoryId(tx, input.session.organizationId, hw.serialNumber);
    await emitComodatoChargeInTx(tx, {
      payerOrgId: input.session.organizationId, consumerAccountId: input.consumerAccountId,
      contractItemId: hw.id, activationChargeId: null, inventoryId,
      productId: hw.productId, quantity: 1, actorId: input.session.userId, now: input.now,
    });
    emittedCount += 1;
  }
  return { emittedCount };
}
