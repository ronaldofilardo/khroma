import { headers } from 'next/headers';
import { createCorrelationId, logger } from '@/lib/logger';
import { ForbiddenError, RateLimitedError, UnauthorizedError, ValidationError } from '@/server/errors';
import { consume, RATE_LIMITS } from '@/server/rate-limit';
import { toSession } from '@/server/session-store';
import { executeAuthTransaction } from '@/server/tenant-transaction';
import { loginInputSchema } from '@/modules/auth/types';
import { processLoginAttempt } from './login-attempt-service';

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
  const parsed = loginInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados de login inválidos.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;
  const correlationId = createCorrelationId();

  const limit = consume({ ...RATE_LIMITS.login, key: `login:ip:${clientIp}` });
  if (!limit.allowed) {
    throw new RateLimitedError(limit.retryAfterSeconds);
  }

  const now = new Date();

  const outcome = await executeAuthTransaction((tx) =>
    processLoginAttempt(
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
    maxAgeSeconds: Math.floor((outcome.record.expiresAt.getTime() - Date.now()) / 1000),
    expiresAt: outcome.record.expiresAt,
    session,
  };
}

/** Extrai o IP do cliente a partir dos cabeçalhos encaminhados pelo proxy. */
export async function readClientIp(): Promise<string> {
  const requestHeaders = await headers();
  const forwarded = requestHeaders.get('x-forwarded-for');
  if (forwarded !== null && forwarded.length > 0) {
    return forwarded.split(',')[0]?.trim() ?? 'unknown';
  }
  return requestHeaders.get('x-real-ip') ?? 'unknown';
}
