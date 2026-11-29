import { CRM_APP_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { ComboEquipmentDraft } from './ComboEquipmentDraft';

export interface ComboPriceBreakdown {
  readonly equipmentAmount: number;
  readonly serviceAmount: number;
  readonly crmLicenseAmount: number | null;
  readonly total: number | null;
  readonly monthlyTotal: number | null;
  readonly potentialEquipmentCount: number;
  readonly chargeableServiceCount: number;
  readonly pendingApprovalCount: number;
  readonly hasChargeableUse: boolean;
}

/**
 * Prévia da 1ª licença: soma todos os itens homologados com preço. Eles
 * nascem DESLIGADO e entram na cobrança quando o toggle for confirmado e o
 * pagamento da 1ª licença aprovado — por isso a projeção é a mesma da
 * recorrência (1ª licença cobra valor integral).
 */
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
  const chargeableServices = [...new Set(serviceIds)].flatMap((serviceId) => {
    const product = productsById.get(serviceId);
    return product &&
      !product.isHardware &&
      product.code !== CRM_APP_SERVICE_CODE &&
      product.currentPrice !== null
      ? [product.currentPrice]
      : [];
  });
  const equipmentAmount = pricedEquipment.reduce((total, amount) => total + amount, 0);
  const serviceAmount = chargeableServices.reduce((total, amount) => total + amount, 0);
  const hasChargeableUse = pricedEquipment.length + chargeableServices.length > 0;
  const crmLicenseAmount = hasChargeableUse && !accountHasEligibleUse ? crmLicensePrice : 0;
  const total =
    crmLicenseAmount === null ? null : equipmentAmount + serviceAmount + crmLicenseAmount;

  return {
    equipmentAmount,
    serviceAmount,
    crmLicenseAmount,
    total,
    monthlyTotal: total,
    potentialEquipmentCount: pricedEquipment.length,
    chargeableServiceCount: chargeableServices.length,
    pendingApprovalCount: members.filter((member) => member.kind === 'thirdParty').length,
    hasChargeableUse,
  };
}
