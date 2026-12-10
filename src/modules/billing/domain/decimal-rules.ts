/**
 * Conversores puros entre valores monetários (number, string ou Decimal-like) e number.
 * Dinheiro sai arredondado para 2 casas; taxa diária usa precisão explícita.
 */
export type NumericLike = number | string | { toString(): string };

/** Converte NumericLike (ou Decimal do Prisma) em number. */
export function toNumber(value: NumericLike): number {
  return typeof value === 'number' ? value : Number(String(value));
}

/** Arredonda valor numérico com precisão explícita (padrão 2 casas). */
export function roundAmount(value: number, precision = 2): number {
  return Number(value.toFixed(precision));
}
