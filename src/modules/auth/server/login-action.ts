import { headers } from 'next/headers';
import { createCorrelationId, logger } from '@/lib/logger';
import { ForbiddenError, RateLimitedError, UnauthorizedError, ValidationError } from '@/server/errors';
import { matchesPassword } from '@/server/password';
import { consume, RATE_LIMITS } from '@/server/rate-limit';
import { createSessionToken, sessionExpiry } from '@/server/session-token';
import { toSession } from '@/server/session-store';
import { executeAuthTransaction } from '@/server/tenant-transaction';
import { decideLockout, nextStateAfterFailure, nextStateAfterSuccess } from '@/modules/auth/domain/lockout-rules';
import { loginInputSchema } from '@/modules/auth/types';

/**
 * Caso de uso de login (R-41, SB-02, SB-03, SB-04).
 * Ordem: rate limit → validação → lockout → verificação de senha → emissão de sessão.
 * Mensagem de falha é única para e-mail inexistente e senha errada: não revela qual campo falhou.
 */

const INVALID_CREDENTIALS = 'Credenciais inválidas.';

type LoginSuccess = {
  readonly token: string;
  readonly maxAgeSeconds: number;
  readonly expiresAt: Date;
  readonly session: ReturnType<typeof toSession>;
};

type AuthTx = Parameters<Parameters<typeof executeAuthTransaction>[0]>[0];

type LoginAttemptOutcome =
  | { readonly kind: 'DENIED' }
  | { readonly kind: 'LOCKED'; readonly retryAfterSeconds: number }
  | {
      readonly kind: 'GRANTED';
      readonly token: string;
      readonly record: Parameters<typeof toSession>[0];
    };

async function processLoginAttempt(
  tx: AuthTx,
  inputEmail: string,
  inputPassword: string,
  clientIp: string,
  clientUserAgent: string | null,
  correlationId: string,
  now: Date,
): Promise<LoginAttemptOutcome> {
  const user = await tx.user.findFirst({
    where: { email: inputEmail, deletedAt: null },
    select: {
      id: true,
      email: true,
      role: true,
      organizationId: true,
      passwordHash: true,
      status: true,
      failedLoginCount: true,
      lockedUntil: true,
    },
  });

  if (user === null) {
    await tx.loginAttempt.create({
      data: { email: inputEmail, succeeded: false, ipAddress: clientIp },
    });
    logger.warn('Login recusado: e-mail inexistente.', { correlationId });
    return { kind: 'DENIED' };
  }

  const lockout = decideLockout(
    { failedLoginCount: user.failedLoginCount, lockedUntil: user.lockedUntil },
    now,
  );
  if (lockout.kind === 'DENY') {
    logger.warn('Login recusado: conta bloqueada.', { userId: user.id, correlationId });
    return { kind: 'LOCKED', retryAfterSeconds: lockout.retryAfterSeconds };
  }

  const passwordMatches = await matchesPassword(inputPassword, user.passwordHash);
  if (!passwordMatches || user.status !== 'ACTIVE') {
    const next = nextStateAfterFailure(
      { failedLoginCount: user.failedLoginCount, lockedUntil: user.lockedUntil },
      now,
    );
    await tx.user.update({
      where: { id: user.id },
      data: { failedLoginCount: next.failedLoginCount, lockedUntil: next.lockedUntil },
    });
    await tx.loginAttempt.create({
      data: { userId: user.id, email: inputEmail, succeeded: false, ipAddress: clientIp },
    });
    logger.warn('Login recusado: credencial inválida ou conta inativa.', {
      userId: user.id,
      correlationId,
    });
    return { kind: 'DENIED' };
  }

  const { token, tokenHash } = createSessionToken();
  const expiresAt = sessionExpiry(now.getTime());
  const created = await tx.session.create({
    data: {
      userId: user.id,
      tokenHash,
      expiresAt,
      ipAddress: clientIp,
      userAgent: clientUserAgent,
    },
    select: { id: true, expiresAt: true },
  });

  await tx.user.update({
    where: { id: user.id },
    data: {
      ...nextStateAfterSuccess(),
      lastLoginAt: now,
    },
  });
  await tx.loginAttempt.create({
    data: { userId: user.id, email: inputEmail, succeeded: true, ipAddress: clientIp },
  });

  return {
    kind: 'GRANTED',
    token,
    record: {
      id: created.id,
      expiresAt: created.expiresAt,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        organizationId: user.organizationId,
      },
    },
  };
}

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
