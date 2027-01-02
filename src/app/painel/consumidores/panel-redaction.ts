import type { AccountDto, ProductOptionDto } from '@/app/painel/consumidores/dto';

/**
 * Remove valores monetários, totais e referências de boleto do DTO quando o
 * papel não possui `billing:read` (ex.: `FUNCIONARIO` — visão técnica).
 */
export function stripAccountFinancials(account: AccountDto): AccountDto {
  return {
    ...account,
    monthlyTotal: 0,
    contractedTotal: 0,
    canReportPayment: false,
    activationGroups: account.activationGroups.map((group) => ({
      kind: group.kind,
      label: group.label,
      chargeId: group.chargeId,
      step: group.step,
      canReportPayment: false,
      hasComodato: group.hasComodato,
    })),
    marginOverview: undefined,
    commercialTerms: undefined,
    items: account.items.map((asset) => ({
      ...asset,
      currentPrice: null,
      estimatedComodatoInstallment: null,
      activeMargin: null,
    })),
  };
}

export function stripProductPrices(
  products: readonly ProductOptionDto[],
): readonly ProductOptionDto[] {
  return products.map((product) => ({
    ...product,
    currentPrice: null,
    pricesByTerm: undefined,
    baseServices: product.baseServices?.map((svc) => ({
      ...svc,
      currentPrice: null,
      pricesByTerm: undefined,
    })),
    associatedServices: product.associatedServices.map((svc) => ({
      ...svc,
      currentPrice: null,
      pricesByTerm: undefined,
    })),
  }));
}
