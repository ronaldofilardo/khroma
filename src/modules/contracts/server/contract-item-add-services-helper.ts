import type { TenantTransaction } from '@/server/tenant-transaction';
import { ValidationError } from '@/server/errors';
import { assertAccountHasEquipmentForStandaloneService } from './contract-item-parent-validation';
import { assertParentCatalogMenu } from './contract-item-menu-validation';
import {
  assertAppPersonalizationRules,
  findKitSharedServiceDuplicate,
  findStandaloneServiceDuplicate,
} from './contract-item-duplicate-validation';
import { CRM_APP_SERVICE_CODE } from './consumer-crm-service';
import { assertServicesHaveCurrentPrice } from './contract-service-price-guard';

type ServiceSummary = { readonly id: string; readonly code?: string; readonly name: string; readonly isHardware: boolean };

/** Resolve lista única de destinos (`undefined` representa serviço avulso sem pai). */
export function resolveTargetParents(
  parentItemId?: string,
  parentItemIds?: readonly string[],
): readonly (string | undefined)[] {
  if (parentItemIds && parentItemIds.length > 0) return Array.from(new Set(parentItemIds));
  return [parentItemId];
}

type TargetLinkResolution =
  | { readonly action: 'SKIP' }
  | { readonly action: 'CREATE'; readonly parentItemId: string | null; readonly equipmentKitId: string | null };

/** Valida compatibilidade no alvo e sinaliza SKIP quando o serviço já existe nele. */
export async function resolveServiceTargetLink(
  tx: TenantTransaction,
  accountId: string,
  targetParentId: string | undefined,
  srv: ServiceSummary,
): Promise<TargetLinkResolution> {
  await assertAppPersonalizationRules(tx, {
    consumerAccountId: accountId, service: srv, parentItemId: targetParentId ?? null, equipmentKitId: null,
  });
  if (!targetParentId) {
    await assertAccountHasEquipmentForStandaloneService(tx, srv, undefined, accountId);
    if (await findStandaloneServiceDuplicate(tx, accountId, srv.id)) return { action: 'SKIP' };
    return { action: 'CREATE', parentItemId: null, equipmentKitId: null };
  }

  const parent = await tx.contractItem.findFirst({
    where: { id: targetParentId, consumerAccountId: accountId, deletedAt: null },
    select: {
      id: true, productId: true, isThirdPartyHardware: true, thirdPartyCategory: true, equipmentKitId: true, status: true,
      product: { select: { isHardware: true, hardwareCategory: true, hasComodato: true, active: true } },
    },
  });
  if (parent === null) throw new ValidationError('Equipamento pai selecionado não encontrado nesta conta.');

  await assertParentCatalogMenu(tx, parent, srv);
  if (await findKitSharedServiceDuplicate(tx, parent.equipmentKitId, srv.id)) return { action: 'SKIP' };

  const duplicate = await tx.contractItem.findFirst({
    where: { parentItemId: parent.id, productId: srv.id, deletedAt: null },
    select: { id: true },
  });
  if (duplicate !== null) return { action: 'SKIP' };
  return { action: 'CREATE', parentItemId: parent.id, equipmentKitId: parent.equipmentKitId ?? null };
}

/** Carrega e valida serviços ativos do catálogo com preço vigente no prazo da conta. */
export async function loadValidatedAccountServices(
  tx: TenantTransaction,
  uniqueIds: readonly string[],
  now: Date,
  contractTermMonths: number,
) {
  const services = await tx.product.findMany({
    where: { id: { in: [...uniqueIds] }, deletedAt: null, active: true, isHardware: false, code: { not: CRM_APP_SERVICE_CODE } },
    select: {
      id: true, code: true, name: true, isHardware: true,
      licensePrices: { orderBy: { validFrom: 'desc' }, select: { termMonths: true, amount: true, validFrom: true, validTo: true } },
    },
  });
  if (services.length !== uniqueIds.length) {
    throw new ValidationError('Um ou mais serviços selecionados são inválidos ou inativos.', {
      serviceIds: ['Selecione apenas serviços ativos do catálogo Khroma.'],
    });
  }
  assertServicesHaveCurrentPrice(services, now, contractTermMonths);
  return services;
}
