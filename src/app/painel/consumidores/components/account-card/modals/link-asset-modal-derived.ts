import type { AccountDto, ProductOptionDto } from '@/app/painel/consumidores/dto';
import { CRM_APP_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';

/** Deriva listas de serviços, equipamentos pai e elegibilidade de CRM para o modal. */
export function deriveLinkModalData(
  account: AccountDto,
  products: readonly ProductOptionDto[],
) {
  const generalServices = products.filter(
    (product) => !product.isHardware && product.code !== CRM_APP_SERVICE_CODE,
  );
  const crmLicensePrice =
    products.find((product) => product.code === CRM_APP_SERVICE_CODE)?.currentPrice ?? null;
  const parentEquipments = account.items.filter(
    (asset) =>
      asset.parentItemId === null &&
      asset.isHardware &&
      asset.replacedByItemId === null,
  );
  const activeParentIds = new Set(
    parentEquipments
      .filter((asset) => asset.status === 'LIGADO' && asset.productActive)
      .map((asset) => asset.id),
  );
  const hasEligibleUse = account.items.some(
    (asset) =>
      asset.productCode !== CRM_APP_SERVICE_CODE &&
      asset.status === 'LIGADO' &&
      asset.productActive &&
      (asset.isHardware ? asset.hasComodato : true) &&
      (asset.parentItemId === null || activeParentIds.has(asset.parentItemId)),
  );

  const productsById = new Map(products.map((product) => [product.id, product]));
  const serviceEligibleParents = parentEquipments.filter((asset) => {
    if (asset.isThirdPartyHardware || !asset.hasComodato) return true;
    const matched = asset.productId ? productsById.get(asset.productId) : undefined;
    return (matched?.associatedServices.length ?? 0) > 0;
  });

  return { generalServices, crmLicensePrice, parentEquipments, serviceEligibleParents, hasEligibleUse };
}
