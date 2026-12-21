/**
 * Regras puras de bloqueio por força bruta (SB-02, R-41).
 * Domínio sem framework, sem I/O, sem ORM (R-05).
 */

export const MAX_FAILED_ATTEMPTS = 5;
export const LOCKOUT_WINDOW_MS = 15 * 60 * 1000;

type LockoutState = {
  readonly failedLoginCount: number;
  readonly lockedUntil: Date | null;
};

type LockoutDecision =
  | { readonly kind: 'ALLOW' }
  | { readonly kind: 'DENY'; readonly retryAfterSeconds: number };

/**
 * Decide se a tentativa pode prosseguir.
 * Bloqueio ativo vence o contador: mesmo com senha correta, a conta está travada.
 */
export function decideLockout(state: LockoutState, now: Date): LockoutDecision {
  if (state.lockedUntil === null) return { kind: 'ALLOW' };
  if (state.lockedUntil.getTime() <= now.getTime()) return { kind: 'ALLOW' };

  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((state.lockedUntil.getTime() - now.getTime()) / 1000),
  );
  return { kind: 'DENY', retryAfterSeconds };
}

/** Próximo estado após uma falha. A quinta falha trava a conta por 15 minutos. */
export function nextStateAfterFailure(state: LockoutState, now: Date): LockoutState {
  if (state.lockedUntil !== null && state.lockedUntil.getTime() <= now.getTime()) {
    return { failedLoginCount: 1, lockedUntil: null };
  }
  const failedLoginCount = state.failedLoginCount + 1;
  if (failedLoginCount < MAX_FAILED_ATTEMPTS) {
    return { failedLoginCount, lockedUntil: null };
  }
  return {
    failedLoginCount,
    lockedUntil: new Date(now.getTime() + LOCKOUT_WINDOW_MS),
  };
}

/** Sucesso de autenticação zera o contador e remove o bloqueio. */
export function nextStateAfterSuccess(): LockoutState {
  return { failedLoginCount: 0, lockedUntil: null };
}
