import type { TenantTransaction } from '@/server/tenant-transaction';
import { ValidationError } from '@/server/errors';
import { isCrmManagedServiceCode } from '@/modules/contracts/domain/consumer-crm';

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
  if (validServices.length !== allServiceIds.length || validServices.some((srv) => isCrmManagedServiceCode(srv.code))) {
    throw new ValidationError(
      'Apenas serviços ativos homologados (exceto licença CRM) podem ser vinculados ao hardware.',
      { baseServiceIds: ['Selecione apenas serviços ativos válidos (exceto KMC-0101).'] },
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

/** Valida e sincroniza vínculos de serviço durante criação ou edição completa de produto. */
export async function syncProductHardwareLinksForMutation(
  tx: TenantTransaction,
  input: {
    readonly mode: 'create' | 'update';
    readonly isHardware: boolean;
    readonly productId: string;
    readonly baseServiceIds?: readonly string[];
    readonly associatedServiceIds?: readonly string[];
  },
) {
  const hasAnyParam = input.baseServiceIds !== undefined || input.associatedServiceIds !== undefined;
  const hasLinks = (input.baseServiceIds?.length ?? 0) > 0 || (input.associatedServiceIds?.length ?? 0) > 0;
  if (!input.isHardware && hasLinks) {
    throw new ValidationError('Apenas produtos de hardware podem vincular serviços.', {
      baseServiceIds: ['Desmarque serviços vinculados para produtos que não são hardware.'],
    });
  }
  if ((input.mode === 'create' && !hasLinks) || !hasAnyParam) return { before: {}, after: {} };
  return syncProductHardwareServices(
    tx,
    input.productId,
    input.isHardware ? input.baseServiceIds : [],
    input.isHardware ? input.associatedServiceIds : [],
  );
}
