import type { TenantTransaction } from '@/server/tenant-transaction';

export type EligibleComodatoHardware = {
  readonly contractItemId: string;
  readonly productId: string;
  readonly productCode: string;
  readonly serialNumber: string;
  readonly inventoryId: string | null;
};

async function loadInventoryBySerial(
  tx: TenantTransaction,
  organizationId: string,
  serials: readonly string[],
): Promise<Map<string, string>> {
  if (serials.length === 0 || typeof tx.equipmentInventory?.findMany !== 'function') {
    return new Map();
  }
  const rows = await tx.equipmentInventory.findMany({
    where: { serialNumber: { in: [...serials] }, assignedOrgId: organizationId },
    select: { id: true, serialNumber: true },
  });
  return new Map((Array.isArray(rows) ? rows : []).map((row) => [row.serialNumber, row.id]));
}

function dedupHardwareUnits(
  hwRows: readonly { readonly id: string; readonly productId: string | null; readonly serialNumber: string | null; readonly product: { readonly code: string } | null }[],
  invBySerial: ReadonlyMap<string, string>,
): EligibleComodatoHardware[] {
  const seenUnits = new Set<string>();
  const result: EligibleComodatoHardware[] = [];
  for (const hw of hwRows) {
    const serial = hw.serialNumber?.trim() ?? '';
    if (!serial || !hw.productId || !hw.product) continue;
    const inventoryId = invBySerial.get(serial) ?? null;
    const dedupKey = inventoryId ?? hw.id;
    if (seenUnits.has(dedupKey)) continue;
    seenUnits.add(dedupKey);
    result.push({ contractItemId: hw.id, productId: hw.productId, productCode: hw.product.code, serialNumber: serial, inventoryId });
  }
  return result;
}

/** Identifica hardwares Khroma em comodato ligados aos serviços da cobrança de ativação. */
export async function findEligibleComodatoHardwaresInTx(
  tx: TenantTransaction,
  input: { readonly organizationId: string; readonly consumerAccountId: string; readonly serviceContractItemIds: readonly string[] },
): Promise<EligibleComodatoHardware[]> {
  if (input.serviceContractItemIds.length === 0 || typeof tx.contractItem?.findMany !== 'function') return [];

  const serviceRows = await tx.contractItem.findMany({
    where: { id: { in: [...input.serviceContractItemIds] }, consumerAccountId: input.consumerAccountId, organizationId: input.organizationId, deletedAt: null },
    select: { id: true, parentItemId: true, equipmentKitId: true },
  });
  if (!Array.isArray(serviceRows) || serviceRows.length === 0) return [];

  const parentIds = [...new Set(serviceRows.map((row) => row.parentItemId).filter((id): id is string => Boolean(id)))];
  const kitIds = [...new Set(serviceRows.map((row) => row.equipmentKitId).filter((id): id is string => Boolean(id)))];
  if (parentIds.length === 0 && kitIds.length === 0) return [];

  const orFilters = [
    ...(parentIds.length > 0 ? [{ id: { in: parentIds } }] : []),
    ...(kitIds.length > 0 ? [{ equipmentKitId: { in: kitIds } }] : []),
  ];
  const hwRows = await tx.contractItem.findMany({
    where: {
      consumerAccountId: input.consumerAccountId, organizationId: input.organizationId,
      deletedAt: null, replacedByItemId: null, isThirdPartyHardware: false, serialNumber: { not: null },
      product: { is: { isHardware: true, hasComodato: true, active: true, deletedAt: null } }, OR: orFilters,
    },
    select: { id: true, productId: true, serialNumber: true, product: { select: { code: true } } },
  });
  if (!Array.isArray(hwRows) || hwRows.length === 0) return [];

  const serials = [...new Set(hwRows.map((row) => row.serialNumber?.trim()).filter((sn): sn is string => Boolean(sn)))];
  const invBySerial = await loadInventoryBySerial(tx, input.organizationId, serials);
  return dedupHardwareUnits(hwRows, invBySerial);
}
