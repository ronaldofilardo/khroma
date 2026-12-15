import type { TenantTransaction } from '@/server/tenant-transaction';
import type { VigencyWindow } from '@/modules/catalog/domain/catalog-vigency-rules';
import type { KitMemberInput } from '../kit-types';

export type PreloadedKitProduct = {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly isHardware: boolean;
  readonly licensePrices: readonly VigencyWindow[];
};

export type KitBatchContext = {
  readonly productsById: ReadonlyMap<string, PreloadedKitProduct>;
  readonly allowedServicesByHardwareId: ReadonlyMap<string, ReadonlySet<string>> | null;
  readonly contractTermMonths?: number;
};

function collectKitProductIds(
  members: readonly KitMemberInput[],
  sharedServiceIds: readonly string[],
) {
  const hardwareSet = new Set<string>();
  const serviceSet = new Set<string>(sharedServiceIds);

  for (const member of members) {
    if (member.kind !== 'thirdParty') {
      hardwareSet.add(member.productId);
    }
    for (const serviceId of member.serviceIds) {
      serviceSet.add(serviceId);
    }
  }

  const hardwareIds = [...hardwareSet];
  const allProductIds = [...new Set([...hardwareIds, ...serviceSet])];
  return { hardwareIds, allProductIds };
}

async function preloadAllowedServices(
  tx: TenantTransaction,
  hardwareIds: readonly string[],
): Promise<ReadonlyMap<string, ReadonlySet<string>> | null> {
  if (hardwareIds.length === 0 || typeof tx.productServiceLink?.findMany !== 'function') {
    return null;
  }

  const links = await tx.productServiceLink.findMany({
    where: { hardwareId: { in: [...hardwareIds] } },
    select: { hardwareId: true, serviceId: true },
  });
  if (!Array.isArray(links)) return null;

  const allowedByHardware = new Map<string, Set<string>>();
  for (const hardwareId of hardwareIds) {
    allowedByHardware.set(hardwareId, new Set<string>());
  }
  for (const link of links) {
    allowedByHardware.get(link.hardwareId)?.add(link.serviceId);
  }
  return allowedByHardware;
}

/**
 * Pré-carrega produtos e compatibilidades do kit em no máximo 2 consultas em lote,
 * eliminando o N+1 dentro da transação de criação do kit (R-50).
 * Retorna null quando o delegate é parcial (ex.: mocks legados de teste).
 */
export async function preloadKitBatchContext(
  tx: TenantTransaction,
  members: readonly KitMemberInput[],
  sharedServiceIds: readonly string[],
  contractTermMonths = 24,
): Promise<KitBatchContext | null> {
  const { hardwareIds, allProductIds } = collectKitProductIds(members, sharedServiceIds);
  if (allProductIds.length === 0 || typeof tx.product?.findMany !== 'function') {
    return null;
  }

  const products = await tx.product.findMany({
    where: { id: { in: allProductIds }, active: true, deletedAt: null },
    select: {
      id: true,
      code: true,
      name: true,
      isHardware: true,
      licensePrices: { select: { termMonths: true, validFrom: true, validTo: true } },
    },
  });
  if (!Array.isArray(products)) return null;

  const productsById = new Map(products.map((prod) => [prod.id, prod]));
  const allowedServicesByHardwareId = await preloadAllowedServices(tx, hardwareIds);
  return { productsById, allowedServicesByHardwareId, contractTermMonths };
}

/** Resolve um produto de serviço no cache em lote ou por consulta direta (fallback). */
export async function resolveKitServiceProduct(
  tx: TenantTransaction,
  serviceId: string,
  batchContext?: KitBatchContext | null,
): Promise<PreloadedKitProduct | null> {
  if (batchContext) return batchContext.productsById.get(serviceId) ?? null;
  return tx.product.findFirst({
    where: { id: serviceId, active: true, deletedAt: null, isHardware: false },
    select: { id: true, code: true, name: true, isHardware: true, licensePrices: true },
  });
}
