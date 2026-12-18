import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { ContractTermMonths } from '@/modules/catalog/domain/contract-term-rules';
import type { KitEquipmentDraft } from './KitEquipmentDraft';
import type { KitPriceBreakdown } from './kit-pricing';
import { computeModalMarginSummary, type ModalMarginControl } from '../hooks/useModalMarginControl';
import { mapEquipmentLines, mapMemberService } from './kit-confirmation-equipment-lines';

export type KitConfirmServiceLine = {
  readonly name: string;
  readonly monthlyAmount: number | null;
  readonly required?: boolean;
};

export type KitConfirmEquipmentLine = {
  readonly label: string;
  readonly detail: string;
  readonly quantity: number;
  readonly unitSupportAmount: number | null;
  readonly services: readonly KitConfirmServiceLine[];
};

export type KitConfirmationSummary = {
  readonly kitName: string; readonly termMonths: ContractTermMonths; readonly dueDay: number;
  readonly equipments: readonly KitConfirmEquipmentLine[]; readonly sharedServices: readonly KitConfirmServiceLine[];
  readonly crmAmount: number; readonly supportMonthlyTotal: number; readonly marginPercent: number;
  readonly includeProducts: boolean; readonly marginAmount: number; readonly clientMonthlyTotal: number;
  readonly secondInstallmentAmount: number | null;
};

function computeMarginFields(
  control: ModalMarginControl | undefined, pricing: KitPriceBreakdown, crmAmount: number, supportMonthlyTotal: number,
) {
  if (!control) {
    return {
      termMonths: 24 as ContractTermMonths, dueDay: 10, marginPercent: 0,
      includeProducts: true, marginAmount: 0, clientMonthlyTotal: supportMonthlyTotal, secondInstallmentAmount: null,
    };
  }
  const marginSummary = computeModalMarginSummary(control, pricing.equipmentAmount, pricing.serviceAmount, crmAmount);
  return {
    termMonths: control.contractTermMonths, dueDay: control.dueDay, marginPercent: control.marginPercent,
    includeProducts: control.includeProducts, marginAmount: marginSummary.breakdown.marginAmount,
    clientMonthlyTotal: marginSummary.finalMonthly,
    secondInstallmentAmount: marginSummary.secondInstallment?.secondInstallmentAmount ?? null,
  };
}

/** Monta o resumo completo de equipamentos × serviços e valores (Suporte vs Cliente Final). */
export function buildKitConfirmationSummary(input: {
  readonly kitName: string; readonly members: readonly KitEquipmentDraft[];
  readonly sharedServiceIds: readonly string[]; readonly products: readonly ProductOptionDto[];
  readonly pricing: KitPriceBreakdown; readonly marginControl?: ModalMarginControl;
}): KitConfirmationSummary {
  const byId = new Map(input.products.map((prod) => [prod.id, prod]));
  const equipments = input.members.flatMap((member) => mapEquipmentLines(member, byId, input.pricing.termMonths));
  const sharedServices = [...new Set(input.sharedServiceIds)]
    .map((serviceId) => mapMemberService(byId, serviceId, input.pricing.termMonths))
    .filter((entry): entry is KitConfirmServiceLine => entry !== null);
  const crmAmount = input.pricing.crmLicenseAmount ?? 0;
  const supportMonthlyTotal = Number((input.pricing.equipmentAmount + input.pricing.serviceAmount + crmAmount).toFixed(2));
  const marginFields = computeMarginFields(input.marginControl, input.pricing, crmAmount, supportMonthlyTotal);
  return { kitName: input.kitName, equipments, sharedServices, crmAmount, supportMonthlyTotal, ...marginFields };
}
