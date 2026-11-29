import type { TenantTransaction } from '@/server/tenant-transaction';

/**
 * Sincroniza os serviços de hardware vinculados a um produto: recria a lista
 * com o serviço base como OBRIGATÓRIO e os associados como OPCIONAIS (Sprint B).
 */
export async function syncProductHardwareServices(
  tx: TenantTransaction,
  hardwareId: string,
  baseServiceId?: string | null,
  associatedServiceIds?: readonly string[],
) {
  await tx.productServiceLink.deleteMany({
    where: { hardwareId },
  });
  const data: { hardwareId: string; serviceId: string; kind: 'OBRIGATORIO' | 'OPCIONAL' }[] = [];
  if (baseServiceId) {
    data.push({ hardwareId, serviceId: baseServiceId, kind: 'OBRIGATORIO' });
  }
  if (associatedServiceIds && associatedServiceIds.length > 0) {
    for (const serviceId of associatedServiceIds) {
      if (serviceId !== baseServiceId) {
        data.push({ hardwareId, serviceId, kind: 'OPCIONAL' });
      }
    }
  }
  if (data.length > 0) {
    await tx.productServiceLink.createMany({ data, skipDuplicates: true });
  }
}
