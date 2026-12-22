import type { AssetDto, ProductOptionDto } from '@/app/painel/consumidores/dto';
import { CRM_APP_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';
import { isAppPersonalizationServiceCode } from '@/modules/contracts/domain/hardware-service-eligibility-rules';

function resolveMenuForEquipment(
  parent: AssetDto,
  products: readonly ProductOptionDto[],
  generalServices: readonly ProductOptionDto[],
) {
  const matched = parent.productId ? products.find((prod) => prod.id === parent.productId) : undefined;
  const usesMenu = Boolean(matched && (matched.hasComodato || matched.associatedServices.length > 0));
  return usesMenu
    ? (matched?.associatedServices.filter((srv) => srv.code !== CRM_APP_SERVICE_CODE && !isAppPersonalizationServiceCode(srv.code)) ?? [])
    : generalServices.filter((srv) => !isAppPersonalizationServiceCode(srv.code));
}

/** Deriva serviços elegíveis (interseção) e quantidade real de licenças para múltiplos equipamentos. */
export function deriveAddServicesOptions(input: {
  readonly accountItems: readonly AssetDto[];
  readonly parentEquipments: readonly AssetDto[];
  readonly products: readonly ProductOptionDto[];
  readonly generalServices: readonly ProductOptionDto[];
  readonly selectedParentIds: readonly string[];
  readonly selectedServiceIds: readonly string[];
}) {
  const hasActiveEquipment = input.parentEquipments.some((eq) => eq.productActive);
  const selectedParents = input.parentEquipments.filter((eq) => input.selectedParentIds.includes(eq.id));
  const isStandalone = selectedParents.length === 0;

  let candidateServices = input.generalServices as readonly {
    readonly id: string;
    readonly code: string;
    readonly name: string;
    readonly currentPrice: number | null;
  }[];

  if (!isStandalone) {
    const menus = selectedParents.map((parent) =>
      resolveMenuForEquipment(parent, input.products, input.generalServices),
    );
    const firstMenu = menus[0] ?? [];
    candidateServices = firstMenu.filter((srv) =>
      menus.every((menu) => menu.some((candidate) => candidate.id === srv.id)),
    );
  }

  const linkedByServiceId: Record<string, number> = {};
  const targetIds = isStandalone ? [null] : selectedParents.map((parent) => parent.id);

  const availableServices = candidateServices.filter((srv) => {
    const linkedCount = targetIds.filter((targetId) => {
      const targetParent = targetId ? selectedParents.find((parent) => parent.id === targetId) : undefined;
      return input.accountItems.some(
        (asset) =>
          asset.replacedByItemId === null &&
          asset.productId === srv.id &&
          (asset.parentItemId === targetId ||
            (Boolean(targetParent?.equipmentKitId) &&
              asset.parentItemId === null &&
              asset.equipmentKitId === targetParent?.equipmentKitId)),
      );
    }).length;
    linkedByServiceId[srv.id] = linkedCount;
    return linkedCount < targetIds.length;
  });

  const pendingTargetsFor = (serviceId: string) =>
    Math.max(0, targetIds.length - (linkedByServiceId[serviceId] ?? 0));

  const selectedList = availableServices.filter((srv) => input.selectedServiceIds.includes(srv.id));
  const totalNewLicenses = selectedList.reduce((sum, srv) => sum + pendingTargetsFor(srv.id), 0);
  const totalMonthly = Number(
    selectedList.reduce(
      (sum, srv) => sum + (srv.currentPrice ?? 0) * pendingTargetsFor(srv.id),
      0,
    ).toFixed(2),
  );
  const hasPricedService = selectedList.some((srv) => srv.currentPrice !== null);
  const hasPartialDuplicates = selectedList.some((srv) => (linkedByServiceId[srv.id] ?? 0) > 0);

  return {
    hasActiveEquipment,
    selectedParents,
    candidateServices,
    availableServices,
    totalNewLicenses,
    totalMonthly,
    hasPricedService,
    hasPartialDuplicates,
  };
}
