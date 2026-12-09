import type { AssetDto, ProductOptionDto } from '@/app/painel/consumidores/dto';
import { CRM_APP_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';

/** Deriva os serviços elegíveis e não duplicados para o equipamento selecionado. */
export function deriveAddServicesOptions(input: {
  readonly accountItems: readonly AssetDto[];
  readonly parentEquipments: readonly AssetDto[];
  readonly products: readonly ProductOptionDto[];
  readonly generalServices: readonly ProductOptionDto[];
  readonly selectedParentId: string;
  readonly selectedServiceIds: readonly string[];
}) {
  const hasActiveEquipment = input.parentEquipments.some((eq) => eq.productActive);
  const selectedParent = input.parentEquipments.find((eq) => eq.id === input.selectedParentId);
  const matchedProduct = selectedParent?.productId
    ? input.products.find((prod) => prod.id === selectedParent.productId)
    : undefined;
  const usesMenu = Boolean(
    matchedProduct && (matchedProduct.hasComodato || matchedProduct.associatedServices.length > 0),
  );
  const candidateServices = usesMenu
    ? (matchedProduct?.associatedServices.filter((srv) => srv.code !== CRM_APP_SERVICE_CODE) ?? [])
    : input.generalServices;
  const linkedIds = new Set(
    input.accountItems
      .filter(
        (asset) =>
          (input.selectedParentId
            ? asset.parentItemId === input.selectedParentId
            : asset.parentItemId === null) &&
          asset.replacedByItemId === null &&
          asset.productId !== null,
      )
      .map((asset) => asset.productId as string),
  );
  const availableServices = candidateServices.filter((srv) => !linkedIds.has(srv.id));
  const totalMonthly = availableServices
    .filter((srv) => input.selectedServiceIds.includes(srv.id))
    .reduce((sum, srv) => sum + (srv.currentPrice ?? 0), 0);

  return {
    hasActiveEquipment,
    selectedParent,
    candidateServices,
    availableServices,
    totalMonthly,
  };
}
