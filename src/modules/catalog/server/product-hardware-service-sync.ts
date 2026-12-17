import type { TenantTransaction } from '@/server/tenant-transaction';

/**
 * Sincroniza os serviços de hardware vinculados a um produto: recria a lista
 * com os serviços básicos como OBRIGATÓRIOS e os associados como OPCIONAIS.
 */
export async function syncProductHardwareServices(
  tx: TenantTransaction,
  hardwareId: string,
  baseServiceIds?: readonly string[],
  associatedServiceIds?: readonly string[],
) {
  await tx.productServiceLink.deleteMany({
    where: { hardwareId },
  });
  const data: { hardwareId: string; serviceId: string; kind: 'OBRIGATORIO' | 'OPCIONAL' }[] = [];
  const requiredIds = new Set(baseServiceIds ?? []);
  for (const serviceId of requiredIds) {
    data.push({ hardwareId, serviceId, kind: 'OBRIGATORIO' });
  }
  if (associatedServiceIds && associatedServiceIds.length > 0) {
    for (const serviceId of associatedServiceIds) {
      if (!requiredIds.has(serviceId)) {
        data.push({ hardwareId, serviceId, kind: 'OPCIONAL' });
      }
    }
  }
  if (data.length > 0) {
    await tx.productServiceLink.createMany({ data, skipDuplicates: true });
  }
}
