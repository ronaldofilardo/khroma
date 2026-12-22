import type { HardwareCategory } from '@prisma/client';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { ValidationError } from '@/server/errors';
import { isCrmManagedServiceCode } from '@/modules/contracts/domain/consumer-crm';
import {
  canHardwareReceiveServices,
  isAppPersonalizationServiceCode,
} from '@/modules/contracts/domain/hardware-service-eligibility-rules';

type ServiceIdsSnapshot = {
  readonly baseServiceIds: readonly string[];
  readonly associatedServiceIds: readonly string[];
};

export type SyncedHardwareServicesSnapshot = {
  readonly before: ServiceIdsSnapshot;
  readonly after: ServiceIdsSnapshot;
};

async function assertValidHardwareServices(tx: TenantTransaction, allServiceIds: readonly string[]): Promise<void> {
  if (allServiceIds.length === 0 || typeof tx.product?.findMany !== 'function') return;
  const validServices = await tx.product.findMany({
    where: { id: { in: [...allServiceIds] }, active: true, deletedAt: null, isHardware: false },
    select: { id: true, code: true },
  });
  if (
    validServices.length !== allServiceIds.length ||
    validServices.some((srv) => isCrmManagedServiceCode(srv.code) || isAppPersonalizationServiceCode(srv.code))
  ) {
    throw new ValidationError(
      'Apenas serviços ativos homologados (exceto KMC-0101 e KMS-0101) podem ser vinculados à câmera.',
      { baseServiceIds: ['Selecione apenas serviços ativos válidos (exceto KMC-0101 e KMS-0101).'] },
    );
  }
}

/**
 * Sincroniza os serviços de hardware vinculados a um produto: valida os serviços,
 * recria os vínculos (OBRIGATÓRIO vs OPCIONAL) e retorna o snapshot before/after para auditoria.
 */
export async function syncProductHardwareServices(
  tx: TenantTransaction,
  hardwareId: string,
  baseServiceIds?: readonly string[],
  associatedServiceIds?: readonly string[],
): Promise<SyncedHardwareServicesSnapshot> {
  const requiredIds = new Set(baseServiceIds ?? []);
  const optionalIds = [...new Set(associatedServiceIds ?? [])].filter((id) => !requiredIds.has(id));
  await assertValidHardwareServices(tx, [...requiredIds, ...optionalIds]);

  const rawExisting = typeof tx.productServiceLink?.findMany === 'function'
    ? await tx.productServiceLink.findMany({ where: { hardwareId }, select: { serviceId: true, kind: true } })
    : [];
  const existingLinks = Array.isArray(rawExisting) ? rawExisting : [];

  await tx.productServiceLink.deleteMany({ where: { hardwareId } });
  const data = [
    ...[...requiredIds].map((serviceId) => ({ hardwareId, serviceId, kind: 'OBRIGATORIO' as const })),
    ...optionalIds.map((serviceId) => ({ hardwareId, serviceId, kind: 'OPCIONAL' as const })),
  ];
  if (data.length > 0) await tx.productServiceLink.createMany({ data, skipDuplicates: true });

  return {
    before: {
      baseServiceIds: existingLinks.filter((link) => link.kind === 'OBRIGATORIO').map((link) => link.serviceId),
      associatedServiceIds: existingLinks.filter((link) => link.kind === 'OPCIONAL').map((link) => link.serviceId),
    },
    after: { baseServiceIds: [...requiredIds], associatedServiceIds: optionalIds },
  };
}

function resolveLinkEligibility(isHardware: boolean, hardwareCategory?: HardwareCategory | null): boolean {
  if (hardwareCategory === undefined) return isHardware;
  return canHardwareReceiveServices({ isHardware, hardwareCategory });
}

/** Valida e sincroniza vínculos de serviço durante criação ou edição completa de produto. */
export async function syncProductHardwareLinksForMutation(
  tx: TenantTransaction,
  input: {
    readonly mode: 'create' | 'update';
    readonly isHardware: boolean;
    readonly hardwareCategory?: HardwareCategory | null;
    readonly productId: string;
    readonly baseServiceIds?: readonly string[];
    readonly associatedServiceIds?: readonly string[];
  },
) {
  const hasAnyParam = input.baseServiceIds !== undefined || input.associatedServiceIds !== undefined;
  const hasLinks = Boolean(input.baseServiceIds?.length || input.associatedServiceIds?.length);
  const eligible = resolveLinkEligibility(input.isHardware, input.hardwareCategory);
  if (!eligible) return clearIneligibleHardwareLinks(tx, input.mode, input.productId, hasLinks);
  if ((input.mode === 'create' && !hasLinks) || !hasAnyParam) return { before: {}, after: {} };
  return syncProductHardwareServices(tx, input.productId, input.baseServiceIds, input.associatedServiceIds);
}

async function clearIneligibleHardwareLinks(
  tx: TenantTransaction,
  mode: 'create' | 'update',
  productId: string,
  hasLinks: boolean,
) {
  if (hasLinks) {
    throw new ValidationError('Somente câmeras podem vincular serviços complementares.', {
      baseServiceIds: ['Remova os serviços vinculados para hardwares que não são câmera.'],
    });
  }
  if (mode === 'update' && typeof tx.productServiceLink?.deleteMany === 'function') {
    await tx.productServiceLink.deleteMany({ where: { hardwareId: productId } });
    return { before: {}, after: { baseServiceIds: [], associatedServiceIds: [] } };
  }
  return { before: {}, after: {} };
}
