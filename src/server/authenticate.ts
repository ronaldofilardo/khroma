import { cache } from 'react';
import { cookies } from 'next/headers';
import { logger } from '@/lib/logger';
import { UnauthorizedError } from '@/server/errors';
import { SESSION_COOKIE_NAME, hashSessionToken } from '@/server/session-token';
import type { Session } from '@/server/session';
import { findSessionByTokenHash, toSession } from '@/server/session-store';

export type AuthenticateOptions = {
  /** Quando false, valida sem renovar o idle timeout da sessão. */
  readonly touchSession?: boolean;
};

/**
 * Autenticação de requisição (R-41).
 * A sessão vem do cookie HttpOnly e é validada no servidor. Nada de identidade no cliente.
 */
export async function authenticateRequest(options?: AuthenticateOptions): Promise<Session> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (token === undefined || token.length === 0) {
    throw new UnauthorizedError();
  }

  const record = await findSessionByTokenHash(hashSessionToken(token), options);
  if (record === null) {
    throw new UnauthorizedError();
  }

  const session = toSession(record);
  logger.debug('Sessão validada.', { userId: session.userId });
  return session;
}

/**
 * Deduplica a validação de sessão dentro de uma mesma renderização RSC (layout + page).
 * Usar apenas em Server Components; Server Actions devem continuar chamando `authenticateRequest()`.
 */
export const getCachedSession = cache(() => authenticateRequest());

const getCachedPassiveSession = cache(() => authenticateRequest({ touchSession: false }));

/** Variante que retorna null em vez de lançar. Deduplicada por requisição via React.cache. */
export async function tryAuthenticateRequest(
  options?: AuthenticateOptions,
): Promise<Session | null> {
  try {
    return options?.touchSession === false
      ? await getCachedPassiveSession()
      : await getCachedSession();
  } catch (thrown) {
    if (thrown instanceof UnauthorizedError) return null;
    throw thrown;
  }
}
