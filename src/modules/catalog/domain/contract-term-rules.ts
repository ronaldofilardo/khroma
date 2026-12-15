/**
 * Regras puras para prazos de contrato/comodato (24, 36 e 48 meses).
 * Domínio puro (R-05): zero dependências de React, Next.js ou Prisma.
 */

export const CONTRACT_TERM_OPTIONS = [24, 36, 48] as const;

export type ContractTermMonths = (typeof CONTRACT_TERM_OPTIONS)[number];

export const DEFAULT_CONTRACT_TERM_MONTHS: ContractTermMonths = 24;

export type TermPricesMap = {
  readonly 24: number | null;
  readonly 36: number | null;
  readonly 48: number | null;
};

export function isValidContractTermMonths(value: unknown): value is ContractTermMonths {
  return value === 24 || value === 36 || value === 48;
}

export function resolveContractTermMonths(value?: number | null): ContractTermMonths {
  return isValidContractTermMonths(value) ? value : DEFAULT_CONTRACT_TERM_MONTHS;
}

export function resolvePriceForTerm(
  pricesByTerm: TermPricesMap | undefined,
  termMonths: ContractTermMonths,
  fallbackPrice: number | null,
): number | null {
  if (!pricesByTerm) return fallbackPrice;
  const termPrice = pricesByTerm[termMonths];
  if (termPrice !== null && termPrice !== undefined) return termPrice;
  return pricesByTerm[DEFAULT_CONTRACT_TERM_MONTHS] ?? fallbackPrice;
}
