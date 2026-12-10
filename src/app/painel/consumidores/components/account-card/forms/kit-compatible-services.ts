import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import { isCrmManagedServiceCode } from '@/modules/contracts/domain/consumer-crm';
import type { KitEquipmentDraft } from './KitEquipmentDraft';

function getCompatibleServiceIds(
  products: readonly ProductOptionDto[],
  members: readonly KitEquipmentDraft[],
): Set<string> | null {
  const selectedProductIds = members
    .filter(
      (member): member is Extract<KitEquipmentDraft, { readonly kind: 'catalog' | 'catalogRequest' }> =>
        member.kind !== 'thirdParty' && Boolean(member.productId),
    )
    .map((member) => member.productId);
  if (selectedProductIds.length === 0) return null;

  const ids = new Set<string>();
  for (const product of products) {
    if (!selectedProductIds.includes(product.id)) continue;
    for (const assoc of product.associatedServices) ids.add(assoc.id);
  }
  return ids;
}

export function filterKitCompatibleServices(
  products: readonly ProductOptionDto[],
  members: readonly KitEquipmentDraft[],
): ProductOptionDto[] {
  const compatibleIds = getCompatibleServiceIds(products, members);
  return products.filter((product) => {
    if (product.isHardware || isCrmManagedServiceCode(product.code)) return false;
    return compatibleIds ? compatibleIds.has(product.id) : true;
  });
}
