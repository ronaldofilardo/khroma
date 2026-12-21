import type { TenantTransaction } from '@/server/tenant-transaction';
import { resolveComodatoHeaderStatus } from '@/modules/billing/domain/comodato-workflow-rules';

async function cancelOrphanComodatoCharge(
  tx: TenantTransaction,
  comodatoChargeId: string,
): Promise<void> {
  const remainingActive = await tx.comodatoChargeInventory.count({
    where: { comodatoChargeId, status: { in: ['ACTIVE', 'RESERVED'] } },
  });
  if (remainingActive > 0) return;

  if (typeof tx.comodatoInstallment?.updateMany === 'function') {
    await tx.comodatoInstallment.updateMany({
      where: { comodatoChargeId, status: { in: ['EMITIDA', 'VENCIDA'] } },
      data: { status: 'CANCELADA' },
    });
  }
  if (
    typeof tx.comodatoInstallment?.findMany !== 'function' ||
    typeof tx.comodatoCharge?.update !== 'function'
  ) {
    return;
  }
  const allInstallments = await tx.comodatoInstallment.findMany({
    where: { comodatoChargeId },
    select: { status: true },
  });
  const statuses = (Array.isArray(allInstallments) ? allInstallments : []).map((row) => row.status);
  await tx.comodatoCharge.update({
    where: { id: comodatoChargeId },
    data: { status: resolveComodatoHeaderStatus(statuses) },
  });
}

/**
 * Libera vínculos `ComodatoChargeInventory` ao devolver hardware na logística reversa.
 * Só cancela parcelas abertas quando não resta nenhum vínculo ACTIVE/RESERVED
 * na mesma `ComodatoCharge` (proteção para comodatos multi-unidade).
 */
export async function cleanupReturnedComodatoLinks(
  tx: TenantTransaction,
  inventoryIds: readonly string[],
  now: Date,
): Promise<void> {
  if (inventoryIds.length === 0 || typeof tx.comodatoChargeInventory?.findMany !== 'function') {
    return;
  }
  const uniqueIds = [...new Set(inventoryIds)];

  const links = await tx.comodatoChargeInventory.findMany({
    where: { inventoryId: { in: uniqueIds }, status: { in: ['ACTIVE', 'RESERVED'] } },
    select: { id: true, comodatoChargeId: true },
  });
  if (Array.isArray(links) && links.length > 0) {
    await tx.comodatoChargeInventory.updateMany({
      where: { id: { in: links.map((link) => link.id) } },
      data: { status: 'RELEASED', replacedAt: now },
    });
    const chargeIds = [...new Set(links.map((link) => link.comodatoChargeId))];
    for (const comodatoChargeId of chargeIds) {
      await cancelOrphanComodatoCharge(tx, comodatoChargeId);
    }
  }

  if (typeof tx.comodatoWithdrawal?.updateMany === 'function') {
    await tx.comodatoWithdrawal.updateMany({
      where: { inventoryId: { in: uniqueIds }, status: { in: ['AGUARDANDO_DESTINO', 'MULTA_APLICADA'] } },
      data: { status: 'DEVOLVIDO', resolvedAt: now },
    });
  }
}
