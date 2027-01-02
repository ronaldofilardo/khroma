/**
 * Conversores puros entre valores monetários (number, string ou Decimal-like) e number.
 * Dinheiro sai arredondado para 2 casas; taxa diária usa precisão explícita.
 */
export type NumericLike = number | string | { toString(): string };

/** Converte NumericLike (ou Decimal do Prisma) em number. */
export function toNumber(value: NumericLike): number {
  return typeof value === 'number' ? value : Number(String(value));
}

/** Arredonda valor numérico half-up com precisão explícita (evita viés IEEE-754 em .005). */
export function roundAmount(value: number, precision = 2): number {
  const factor = 10 ** precision;
  const scaled = value * factor;
  const eps = Number.EPSILON * Math.max(1, Math.abs(scaled)) * 4;
  return Math.round(scaled + (value >= 0 ? eps : -eps)) / factor;
}

/** Converte valor monetário em inteiro de centavos com arredondamento half-up. */
export function toCents(value: NumericLike): number {
  const numeric = toNumber(value);
  const scaled = numeric * 100;
  const eps = Number.EPSILON * Math.max(1, Math.abs(scaled)) * 4;
  return Math.round(scaled + (numeric >= 0 ? eps : -eps));
}

/** Converte inteiro de centavos em number com 2 casas decimais exatas. */
export function fromCents(cents: number): number {
  return Math.round(cents) / 100;
}
