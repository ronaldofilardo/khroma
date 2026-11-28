import { CRM_APP_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { ComboEquipmentDraft } from './ComboEquipmentDraft';

export interface ComboPriceBreakdown {
  readonly equipmentAmount: number;
  readonly serviceAmount: number;
  readonly crmLicenseAmount: number | null;
  readonly total: number | null;
  readonly monthlyTotal: number | null;
  readonly chargeableEquipmentCount: number;
  readonly potentialEquipmentCount: number;
  readonly chargeableServiceCount: number;
  readonly pendingApprovalCount: number;
  readonly hasChargeableUse: boolean;
  readonly hasPotentialUse: boolean;
}

export function calculateComboPriceBreakdown(
  accountHasEligibleUse: boolean,
  members: readonly ComboEquipmentDraft[],
  serviceIds: readonly string[],
  products: readonly ProductOptionDto[],
  crmLicensePrice: number | null,
): ComboPriceBreakdown {
  const productsById = new Map(products.map((product) => [product.id, product]));
  const pricedEquipment = members.flatMap((member) => {
    if (member.kind !== 'catalog') return [];
    const product = productsById.get(member.productId);
    return product?.isHardware && product.currentPrice !== null ? [product.currentPrice] : [];
  });
  const chargeableEquipment = members.flatMap((member) => {
    if (member.kind !== 'catalog' || member.status !== 'LIGADO') return [];
    const product = productsById.get(member.productId);
    return product?.isHardware && product.currentPrice !== null ? [product.currentPrice] : [];
  });
  const chargeableServices = [...new Set(serviceIds)].flatMap((serviceId) => {
    const product = productsById.get(serviceId);
    return product &&
      !product.isHardware &&
      product.code !== CRM_APP_SERVICE_CODE &&
      product.currentPrice !== null
      ? [product.currentPrice]
      : [];
  });
  const equipmentAmount = chargeableEquipment.reduce((total, amount) => total + amount, 0);
  const monthlyEquipmentAmount = pricedEquipment.reduce((total, amount) => total + amount, 0);
  const serviceAmount = chargeableServices.reduce((total, amount) => total + amount, 0);
  const hasChargeableUse = chargeableEquipment.length + chargeableServices.length > 0;
  const hasPotentialUse = pricedEquipment.length + chargeableServices.length > 0;
  const crmLicenseAmount =
    hasChargeableUse && !accountHasEligibleUse ? crmLicensePrice : 0;
  const monthlyCrmLicenseAmount =
    hasPotentialUse && !accountHasEligibleUse ? crmLicensePrice : 0;
  const total =
    crmLicenseAmount === null ? null : equipmentAmount + serviceAmount + crmLicenseAmount;
  const monthlyTotal =
    monthlyCrmLicenseAmount === null
      ? null
      : monthlyEquipmentAmount + serviceAmount + monthlyCrmLicenseAmount;

  return {
    equipmentAmount,
    serviceAmount,
    crmLicenseAmount,
    total,
    monthlyTotal,
    chargeableEquipmentCount: chargeableEquipment.length,
    potentialEquipmentCount: pricedEquipment.length,
    chargeableServiceCount: chargeableServices.length,
    pendingApprovalCount: members.filter((member) => member.kind === 'thirdParty').length,
    hasChargeableUse,
    hasPotentialUse,
  };
}
