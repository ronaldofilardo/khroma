/**
 * Regras de catálogo do SUPORTE (Sprint B, §6.1 do escopo consolidado).
 * Domínio puro: nada de Prisma, UI ou servidor (R-05).
 *
 * - Preço de licença é 1:1 por produto e por vigência. Sem preço vigente,
 *   o licenciamento é recusado (D-16, cenário "Licença sem preço vigente").
 * - Participação só é usada quando APROVADA e vigente. Não há exigência de
 *   soma igual a 100% (revisão 1.1 — fim da regra de 100%).
 * - Política de inadimplência é versionada; a vigente é a de vigência aberta
 *   mais recente (§6.1, block_after_days padrão 5).
 */

export type VigencyWindow = {
  readonly validFrom: Date;
  readonly validTo: Date | null;
};

/** Janela [validFrom, validTo) vigente na data `at`. */
export function isVigent(window: VigencyWindow, at: Date): boolean {
  if (window.validFrom > at) return false;
  if (window.validTo === null) return true;
  return window.validTo > at;
}

/** Preço de licença vigente na data `at`; null quando não há (não licencia). */
export function findCurrentLicensePrice<T extends VigencyWindow>(
  prices: readonly T[],
  at: Date,
): T | null {
  let current: T | null = null;
  for (const price of prices) {
    if (!isVigent(price, at)) continue;
    if (current === null || price.validFrom > current.validFrom) current = price;
  }
  return current;
}

export function hasCurrentLicensePrice(prices: readonly VigencyWindow[], at: Date): boolean {
  return findCurrentLicensePrice(prices, at) !== null;
}

export type ParticipationRule = VigencyWindow & {
  readonly status: 'RASCUNHO' | 'APROVADA';
};

/**
 * Participações utilizáveis: só regra APROVADA e vigente entra na divisão
 * (critério da Sprint B: "regra não aprovada não é usada").
 */
export function getUsableParticipations<T extends ParticipationRule>(
  rules: readonly T[],
  at: Date,
): T[] {
  return rules.filter((rule) => rule.status === 'APROVADA' && isVigent(rule, at));
}

/** Política vigente: a de maior início entre as janelas abertas em `at`. */
export function findCurrentPolicy<T extends VigencyWindow>(
  policies: readonly T[],
  at: Date,
): T | null {
  let current: T | null = null;
  for (const policy of policies) {
    if (!isVigent(policy, at)) continue;
    if (current === null || policy.validFrom > current.validFrom) current = policy;
  }
  return current;
}

/**
 * Conflito de vigência ao abrir uma nova janela: a nova não pode começar
 * antes do início da janela já aberta do mesmo registro.
 */
export function getVigencyConflictError(
  newValidFrom: Date,
  openWindow: VigencyWindow | null,
): string | null {
  if (openWindow === null) return null;
  if (newValidFrom <= openWindow.validFrom) {
    return 'A nova vigência deve começar depois da vigência atual.';
  }
  return null;
}

/** Valida a parcela de uma participação (0 < parcela <= 100). */
export function getShareValidationError(sharePercent: number): string | null {
  if (!Number.isFinite(sharePercent)) return 'Parcela inválida.';
  if (sharePercent <= 0) return 'A parcela deve ser maior que zero.';
  if (sharePercent > 100) return 'A parcela não pode ultrapassar 100%.';
  return null;
}

/** Dias de inadimplência: inteiros não negativos. Tolerância e bloqueio são
 * parâmetros separados (Q-07): cada um é calibrado livremente em tela. */
export function getPolicyDaysValidationError(input: {
  readonly blockAfterDays: number;
  readonly toleranceDays: number;
}): string | null {
  if (!Number.isInteger(input.blockAfterDays) || input.blockAfterDays < 0) {
    return 'Dias até o bloqueio devem ser um número inteiro maior ou igual a zero.';
  }
  if (!Number.isInteger(input.toleranceDays) || input.toleranceDays < 0) {
    return 'Dias de tolerância devem ser um número inteiro maior ou igual a zero.';
  }
  return null;
}
