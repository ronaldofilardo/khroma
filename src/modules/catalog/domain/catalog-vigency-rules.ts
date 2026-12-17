export type VigencyWindow = {
  readonly validFrom: Date;
  readonly validTo: Date | null;
  readonly termMonths?: number | null;
};

/** Janela [validFrom, validTo) vigente na data `at`. */
export function isVigent(window: VigencyWindow, at: Date): boolean {
  if (window.validFrom > at) return false;
  if (window.validTo === null) return true;
  return window.validTo > at;
}

/** Preço de licença vigente na data `at` para o prazo solicitado (padrão 24 meses). */
export function findCurrentLicensePrice<T extends VigencyWindow>(
  prices: readonly T[],
  at: Date,
  termMonths = 24,
): T | null {
  let current: T | null = null;
  for (const price of prices) {
    if ((price.termMonths ?? 24) !== termMonths) continue;
    if (!isVigent(price, at)) continue;
    if (current === null || price.validFrom > current.validFrom) current = price;
  }
  return current;
}

export function hasCurrentLicensePrice(
  prices: readonly VigencyWindow[],
  at: Date,
  termMonths = 24,
): boolean {
  return findCurrentLicensePrice(prices, at, termMonths) !== null;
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
