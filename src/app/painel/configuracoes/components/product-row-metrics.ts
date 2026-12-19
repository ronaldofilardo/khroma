import type { LinkDto, ParticipationDto, PriceDto } from '@/app/painel/configuracoes/dto';

/** Calcula os valores vigentes de preço, comodato Fornecedor, repasses e saldo Khroma. */
export function computeProductRowMetrics(
  productId: string,
  prices: readonly PriceDto[],
  links: readonly LinkDto[],
  participations: readonly ParticipationDto[],
) {
  const productPrices = prices.filter((price) => price.productId === productId);
  const currentPrice =
    productPrices.find((price) => price.vigent && (price.termMonths ?? 24) === 24) ??
    productPrices.find((price) => price.vigent);
  const productLinks = links.filter((link) => link.productId === productId && link.vigent);
  const productParticipations = participations.filter((rule) => rule.productId === productId);
  const activeRules = productParticipations.filter((rule) => rule.usable);

  const priceAmount = currentPrice ? currentPrice.amount : 0;
  const currentLink = productLinks[0];
  const supplierComodato = currentLink ? currentLink.repassAmount : 0;
  const totalRepasses = activeRules
    .filter((rule) => rule.actor !== 'SUPORTE')
    .reduce((acc, rule) => acc + (rule.shareAmount > 0 ? rule.shareAmount : 0), 0);
  const khromaExplicitShare = activeRules
    .filter((rule) => rule.actor === 'SUPORTE')
    .reduce((acc, rule) => acc + (rule.shareAmount > 0 ? rule.shareAmount : 0), 0);
  const saldoKhroma =
    khromaExplicitShare > 0 ? khromaExplicitShare : priceAmount - (totalRepasses + supplierComodato);

  return {
    productPrices,
    currentPrice,
    productLinks,
    productParticipations,
    supplierComodato,
    totalRepasses,
    saldoKhroma,
  };
}
