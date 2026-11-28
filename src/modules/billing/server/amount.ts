/**
 * Converte valor monetário do banco (Decimal) em `number`.
 * O Prisma expõe Decimal com `toString`; o arredondamento é feito pelas
 * regras de domínio (`scaleAmounts`, `sumAmounts`).
 */
export function toNumber(value: { toString(): string }): number {
  return Number(String(value));
}
