/**
 * Regras puras de compatibilidade entre Hardware e Serviços (Sprint D).
 * Domínio puro: sem dependências de Prisma, React ou I/O (R-05).
 */

export interface CompatibilityCheckResult {
  readonly isValid: boolean;
  readonly incompatibleServiceIds: readonly string[];
}

/**
 * Valida se os serviços selecionados pertencem ao cardápio de serviços
 * homologados pelo SUPORTE para aquele hardware (ProductServiceLink).
 */
export function checkHardwareServiceCompatibility(
  allowedServiceIds: readonly string[],
  requestedServiceIds: readonly string[],
): CompatibilityCheckResult {
  const allowedSet = new Set(allowedServiceIds);
  const incompatible = requestedServiceIds.filter((id) => !allowedSet.has(id));

  return {
    isValid: incompatible.length === 0,
    incompatibleServiceIds: incompatible,
  };
}

/**
 * Calcula o valor mensal total somando o preço base do hardware aos
 * adicionais selecionados no cardápio de serviços.
 */
export function calculateEquipmentWithAddonsMonthlyTotal(
  baseHardwarePrice: number,
  addonPrices: readonly number[],
): number {
  const addonsSum = addonPrices.reduce((acc, curr) => acc + curr, 0);
  return Math.round((baseHardwarePrice + addonsSum) * 100) / 100;
}
