import { isCrmManagedServiceCode } from '@/modules/contracts/domain/consumer-crm';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { ContractTermMonths } from '@/modules/catalog/domain/contract-term-rules';
import type { KitEquipmentDraft } from './KitEquipmentDraft';
import { resolveUnitServiceLists } from './kit-unit-services';

export interface KitPriceBreakdown {
  readonly equipmentAmount: number;
  readonly serviceAmount: number;
  readonly crmLicenseAmount: number | null;
  readonly total: number | null;
  readonly monthlyTotal: number | null;
  readonly potentialEquipmentCount: number;
  readonly chargeableServiceCount: number;
  readonly equipmentNames?: readonly string[];
  readonly serviceNames?: readonly string[];
  readonly pendingApprovalCount: number;
  readonly pendingShipmentCount: number;
  readonly hasChargeableUse: boolean;
  readonly termMonths: ContractTermMonths;
}

export function resolveProductPrice(
  product: ProductOptionDto,
  termMonths: ContractTermMonths,
): number | null {
  return product.pricesByTerm ? product.pricesByTerm[termMonths] : product.currentPrice;
}

/**
 * Prévia da 1ª licença: soma todos os itens homologados com preço. Eles
 * nascem DESLIGADO e entram na cobrança quando o toggle for confirmado e o
 * pagamento da 1ª licença aprovado — por isso a projeção é a mesma da
 * recorrência (1ª licença cobra valor integral).
 */
export function calculateKitPriceBreakdown(
  accountHasEligibleUse: boolean,
  members: readonly KitEquipmentDraft[],
  serviceIds: readonly string[],
  products: readonly ProductOptionDto[],
  crmLicensePrice: number | null,
  termMonths: ContractTermMonths = 24,
): KitPriceBreakdown {
  const productsById = new Map(products.map((product) => [product.id, product]));
  const pricedEquipment = members.flatMap((member) => {
    if (member.kind !== 'catalog' && member.kind !== 'catalogRequest') return [];
    const product = productsById.get(member.productId);
    if (!product?.isHardware) return [];
    const price = resolveProductPrice(product, termMonths);
    if (price === null) return [];
    const qty = member.kind === 'catalogRequest' ? Math.max(1, member.quantity) : 1;
    return Array.from({ length: qty }, () => ({ price, name: product.name }));
  });
  const memberServiceEntries = members.flatMap((member) => {
    const hardware = member.kind === 'thirdParty' ? undefined : productsById.get(member.productId);
    const baseIds = (hardware?.baseServices ?? []).map((service) => service.id);
    return resolveUnitServiceLists(member).flatMap((unitOptionalIds) => {
      const combined = new Set([...baseIds, ...unitOptionalIds]);
      return [...combined].flatMap((serviceId) => {
        const product = productsById.get(serviceId);
        if (!product || product.isHardware || isCrmManagedServiceCode(product.code)) return [];
        const price = resolveProductPrice(product, termMonths);
        return price === null ? [] : [{ price, name: product.name }];
      });
    });
  });
  const sharedServiceEntries = [...new Set(serviceIds)].flatMap((serviceId) => {
    const product = productsById.get(serviceId);
    if (!product || product.isHardware || isCrmManagedServiceCode(product.code)) return [];
    const price = resolveProductPrice(product, termMonths);
    return price === null ? [] : [{ price, name: product.name }];
  });
  const chargeableServices = [...memberServiceEntries, ...sharedServiceEntries];
  const equipmentAmount = Number(pricedEquipment.reduce((total, entry) => total + entry.price, 0).toFixed(2));
  const serviceAmount = Number(chargeableServices.reduce((total, entry) => total + entry.price, 0).toFixed(2));
  const hasChargeableUse = pricedEquipment.length + chargeableServices.length > 0;
  const crmLicenseAmount = hasChargeableUse && !accountHasEligibleUse ? crmLicensePrice : 0;
  const total =
    crmLicenseAmount === null ? null : Number((equipmentAmount + serviceAmount + crmLicenseAmount).toFixed(2));
  const pendingShipmentCount = members.reduce(
    (sum, member) => sum + (member.kind === 'catalogRequest' ? Math.max(1, member.quantity) : 0),
    0,
  );

  return {
    equipmentAmount,
    serviceAmount,
    crmLicenseAmount,
    total,
    monthlyTotal: total,
    potentialEquipmentCount: pricedEquipment.length,
    chargeableServiceCount: chargeableServices.length,
    equipmentNames: pricedEquipment.map((entry) => entry.name),
    serviceNames: chargeableServices.map((entry) => entry.name),
    pendingApprovalCount: members.filter((member) => member.kind === 'thirdParty').length,
    pendingShipmentCount,
    hasChargeableUse,
    termMonths,
  };
}
