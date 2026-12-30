import { headers } from 'next/headers';
import { createCorrelationId, logger } from '@/lib/logger';
import { extractTrustedClientIp } from '@/server/client-ip';
import { ForbiddenError, RateLimitedError, UnauthorizedError, ValidationError } from '@/server/errors';
import { RATE_LIMITS } from '@/server/rate-limit';
import { consumePersistent } from '@/server/rate-limit-pg';
import { toSession } from '@/server/session-store';
import { executeAuthTransaction } from '@/server/tenant-transaction';
import { SESSION_ABSOLUTE_TTL_MS } from '@/server/session-token';
import { loginInputSchema } from '@/modules/auth/types';
import { authenticateUser } from './login-attempt-service';

/**
 * Caso de uso de login (R-41, SB-02, SB-03, SB-04).
 * Ordem: rate limit → validação → lockout → verificação de senha → emissão de sessão.
 */

const INVALID_CREDENTIALS = 'Credenciais inválidas.';

type LoginSuccess = {
  readonly token: string;
  readonly maxAgeSeconds: number;
  readonly expiresAt: Date;
  readonly session: ReturnType<typeof toSession>;
};

export async function loginWithPassword(
  rawInput: unknown,
  clientIp: string,
  clientUserAgent: string | null,
): Promise<LoginSuccess> {
  const correlationId = createCorrelationId();

  const limit = await consumePersistent({ ...RATE_LIMITS.login, key: `login:ip:${clientIp}` });
  if (!limit.allowed) {
    throw new RateLimitedError(limit.retryAfterSeconds);
  }

  const parsed = loginInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados de login inválidos.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  const now = new Date();

  const outcome = await executeAuthTransaction((tx) =>
    authenticateUser(
      tx,
      input.email,
      input.password,
      clientIp,
      clientUserAgent,
      correlationId,
      now,
    ),
  );

  if (outcome.kind === 'LOCKED') {
    throw new ForbiddenError(
      `Conta temporariamente bloqueada. Tente em ${outcome.retryAfterSeconds} segundos.`,
    );
  }
  if (outcome.kind === 'DENIED') {
    throw new UnauthorizedError(INVALID_CREDENTIALS);
  }

  const session = toSession(outcome.record);
  logger.info('Login concedido.', { userId: session.userId, correlationId });

  return {
    token: outcome.token,
    maxAgeSeconds: Math.floor(SESSION_ABSOLUTE_TTL_MS / 1000),
    expiresAt: outcome.record.expiresAt,
    session,
  };
}

/** Extrai o IP confiável do cliente priorizando cabeçalhos assinados pelo proxy. */
export async function readClientIp(): Promise<string> {
  const requestHeaders = await headers();
  return extractTrustedClientIp(requestHeaders).ip ?? 'unknown';
}
