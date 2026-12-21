import type { TenantTransaction } from '@/server/tenant-transaction';

/**
 * Busca os seriais de câmeras/componentes acoplados aos equipamentos já instalados
 * na conta, na mesma transação RLS do detalhe da conta (sem N+1).
 */
export async function queryInstalledBundleSerialsTx(
  tx: TenantTransaction,
  organizationId: string,
  serialNumbers: readonly string[],
): Promise<ReadonlyMap<string, readonly string[]>> {
  const uniqueSerials = [...new Set(serialNumbers.filter((sn) => sn.trim().length > 0))];
  if (uniqueSerials.length === 0 || !tx.equipmentInventory) return new Map();

  const rows = await tx.equipmentInventory.findMany({
    where: {
      assignedOrgId: organizationId,
      serialNumber: { in: uniqueSerials },
    },
    select: {
      serialNumber: true,
      bundleComponents: {
        select: { serialNumber: true },
        orderBy: { serialNumber: 'asc' },
      },
    },
  });

  const bundles = new Map<string, readonly string[]>();
  for (const row of rows) {
    if (row.bundleComponents.length > 0) {
      bundles.set(
        row.serialNumber,
        row.bundleComponents.map((comp) => comp.serialNumber),
      );
    }
  }
  return bundles;
}
