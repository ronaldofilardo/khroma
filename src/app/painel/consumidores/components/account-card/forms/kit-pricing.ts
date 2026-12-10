import { isCrmManagedServiceCode } from '@/modules/contracts/domain/consumer-crm';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { KitEquipmentDraft } from './KitEquipmentDraft';

export interface KitPriceBreakdown {
  readonly equipmentAmount: number;
  readonly serviceAmount: number;
  readonly crmLicenseAmount: number | null;
  readonly total: number | null;
  readonly monthlyTotal: number | null;
  readonly potentialEquipmentCount: number;
  readonly chargeableServiceCount: number;
  readonly pendingApprovalCount: number;
  readonly pendingShipmentCount: number;
  readonly hasChargeableUse: boolean;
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
): KitPriceBreakdown {
  const productsById = new Map(products.map((product) => [product.id, product]));
  const pricedEquipment = members.flatMap((member) => {
    if (member.kind !== 'catalog' && member.kind !== 'catalogRequest') return [];
    const product = productsById.get(member.productId);
    if (!product?.isHardware || product.currentPrice === null) return [];
    const qty = member.kind === 'catalogRequest' ? Math.max(1, member.quantity) : 1;
    return Array.from({ length: qty }, () => product.currentPrice as number);
  });
  const memberServicePrices = members.flatMap((member) => {
    const qty = member.kind === 'catalogRequest' ? Math.max(1, member.quantity) : 1;
    return [...new Set(member.serviceIds ?? [])].flatMap((serviceId) => {
      const product = productsById.get(serviceId);
      if (
        !product ||
        product.isHardware ||
        isCrmManagedServiceCode(product.code) ||
        product.currentPrice === null
      ) {
        return [];
      }
      return Array.from({ length: qty }, () => product.currentPrice as number);
    });
  });
  const sharedServicePrices = [...new Set(serviceIds)].flatMap((serviceId) => {
    const product = productsById.get(serviceId);
    return product &&
      !product.isHardware &&
      !isCrmManagedServiceCode(product.code) &&
      product.currentPrice !== null
      ? [product.currentPrice]
      : [];
  });
  const chargeableServices = [...memberServicePrices, ...sharedServicePrices];
  const equipmentAmount = pricedEquipment.reduce((total, amount) => total + amount, 0);
  const serviceAmount = chargeableServices.reduce((total, amount) => total + amount, 0);
  const hasChargeableUse = pricedEquipment.length + chargeableServices.length > 0;
  const crmLicenseAmount = hasChargeableUse && !accountHasEligibleUse ? crmLicensePrice : 0;
  const total =
    crmLicenseAmount === null ? null : equipmentAmount + serviceAmount + crmLicenseAmount;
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
    pendingApprovalCount: members.filter((member) => member.kind === 'thirdParty').length,
    pendingShipmentCount,
    hasChargeableUse,
  };
}
