import { cache } from 'react';
import { cookies } from 'next/headers';
import { logger } from '@/lib/logger';
import { UnauthorizedError } from '@/server/errors';
import { SESSION_COOKIE_NAME, hashSessionToken } from '@/server/session-token';
import type { Session } from '@/server/session';
import { findSessionByTokenHash, toSession } from '@/server/session-store';

/**
 * Autenticação de requisição (R-41).
 * A sessão vem do cookie HttpOnly e é validada no servidor. Nada de identidade no cliente.
 */
export async function authenticateRequest(): Promise<Session> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (token === undefined || token.length === 0) {
    throw new UnauthorizedError();
  }

  const record = await findSessionByTokenHash(hashSessionToken(token));
  if (record === null) {
    throw new UnauthorizedError();
  }

  const session = toSession(record);
  logger.debug('Sessão validada.', { userId: session.userId });
  return session;
}

/** Variante que retorna null em vez de lançar. Para páginas que redirecionam. */
export async function tryAuthenticateRequest(): Promise<Session | null> {
  try {
    return await authenticateRequest();
  } catch (thrown) {
    if (thrown instanceof UnauthorizedError) return null;
    throw thrown;
  }
}

/**
 * Deduplica a validação de sessão dentro de uma mesma renderização RSC (layout + page).
 * Usar apenas em Server Components; Server Actions devem continuar chamando `authenticateRequest()`.
 */
export const getCachedSession = cache(authenticateRequest);
