import { ValidationError } from '@/server/errors';
import { toNumber } from '@/modules/billing/server/amount';
import { findCurrentLicensePrice } from '@/modules/catalog/domain/catalog-vigency-rules';

type PricedAsset = {
  readonly product: {
    readonly code: string;
    readonly licensePrices: readonly {
      readonly termMonths?: number;
      readonly validFrom: Date;
      readonly validTo: Date | null;
      readonly amount: { toString(): string };
    }[];
  };
};

/** Resolve os preços vigentes de cada ativo conforme `contractTermMonths` da conta. */
export function resolveFaturableItemPrices(
  assets: readonly PricedAsset[],
  now: Date,
  contractTermMonths = 24,
): number[] {
  const missingCodes: string[] = [];
  const prices: number[] = [];

  for (const asset of assets) {
    const current = findCurrentLicensePrice(asset.product.licensePrices, now, contractTermMonths);
    if (current === null) {
      if (!missingCodes.includes(asset.product.code)) missingCodes.push(asset.product.code);
    } else {
      prices.push(toNumber(current.amount));
    }
  }

  if (missingCodes.length > 0) {
    const message = `Licença sem preço vigente: ${missingCodes.join(', ')}. Cadastre o preço no SUPORTE antes de faturar.`;
    throw new ValidationError(message, { period: [message] });
  }
  return prices;
}
