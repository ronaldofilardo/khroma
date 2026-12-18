import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { NotFoundError } from '@/server/errors';
import { isCrmManagedServiceCode } from '../domain/consumer-crm';
import { assertServicesHaveCurrentPrice } from './contract-service-price-guard';

/** Cria os serviços ligados como filhos do ativo recém-criado em lote, sem N+1 (sempre DESLIGADOS). */
export async function createLinkedServices(
  tx: TenantTransaction,
  session: Session,
  account: { readonly id: string },
  product: { readonly id: string; readonly name: string; readonly isHardware: boolean },
  asset: { readonly id: string },
  serialNumber: string | null,
  serviceIds: readonly string[] | undefined,
  now: Date,
  contractTermMonths = 24,
): Promise<void> {
  const requiredServiceIds =
    product.isHardware && typeof tx.productServiceLink?.findMany === 'function'
      ? (
          await tx.productServiceLink.findMany({
            where: { hardwareId: product.id, kind: 'OBRIGATORIO' },
            select: { serviceId: true },
          })
        ).map((link) => link.serviceId)
      : [];
  const allServiceIds = [...new Set([...requiredServiceIds, ...(serviceIds ?? [])])];
  if (allServiceIds.length === 0) return;

  const loadedServices = await tx.product.findMany({
    where: { id: { in: allServiceIds }, deletedAt: null, active: true, isHardware: false },
    select: {
      id: true,
      code: true,
      name: true,
      licensePrices: {
        orderBy: { validFrom: 'desc' },
        select: { termMonths: true, amount: true, validFrom: true, validTo: true },
      },
    },
  });
  const serviceById = new Map(loadedServices.map((srv) => [srv.id, srv]));
  const orderedServices = allServiceIds.map((id) => {
    const service = serviceById.get(id);
    if (!service || isCrmManagedServiceCode(service.code)) {
      throw new NotFoundError('Serviço homologado não encontrado.');
    }
    return service;
  });

  assertServicesHaveCurrentPrice(orderedServices, now, contractTermMonths);

  const rows = orderedServices.map((service) => ({
    organizationId: session.organizationId,
    consumerAccountId: account.id,
    productId: service.id,
    parentItemId: asset.id,
    description: `Serviço ${service.name} (vinculado a ${product.name} S/N: ${serialNumber ?? 'N/A'})`.slice(0, 200),
    status: 'DESLIGADO' as const,
    activationStatus: 'DESATIVADO' as const,
    enabledAt: null,
    disabledAt: now,
  }));

  if (rows.length > 1 && typeof tx.contractItem.createMany === 'function') {
    await tx.contractItem.createMany({ data: rows });
    return;
  }
  for (const row of rows) {
    await tx.contractItem.create({ data: row });
  }
}
