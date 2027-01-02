import { logger } from '@/lib/logger';
import { matchesPassword } from '@/server/password';
import type { TenantTransaction } from '@/server/tenant-transaction';
import {
  decideLockout,
  nextStateAfterFailure,
} from '@/modules/auth/domain/lockout-rules';
import { grantLoginSession, type GrantedLogin } from './login-session-grant';

type LoginAttemptOutcome =
  | { readonly kind: 'DENIED' }
  | { readonly kind: 'LOCKED'; readonly retryAfterSeconds: number }
  | ({ readonly kind: 'GRANTED' } & GrantedLogin);

/**
 * Tenta autenticar dentro da transação AUTH (R-41, SB-02, SB-03).
 * Mensagem de falha única para e-mail inexistente e senha errada: não revela
 * qual campo falhou. Retorno discriminado para a ação de login traduzir em erro.
 */
export async function authenticateUser(
  tx: TenantTransaction,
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
  await tx.$queryRaw`SELECT "id" FROM "users" WHERE "id" = ${user.id}::uuid FOR UPDATE`;
  const fresh = (await tx.user.findUnique({
    where: { id: user.id },
    select: { status: true, failedLoginCount: true, lockedUntil: true },
  })) ?? { status: user.status, failedLoginCount: user.failedLoginCount, lockedUntil: user.lockedUntil };

  const lockedAfterHash = decideLockout(
    { failedLoginCount: fresh.failedLoginCount, lockedUntil: fresh.lockedUntil },
    now,
  );
  if (lockedAfterHash.kind === 'DENY') {
    logger.warn('Login recusado: conta bloqueada.', { userId: user.id, correlationId });
    return { kind: 'LOCKED', retryAfterSeconds: lockedAfterHash.retryAfterSeconds };
  }

  if (!passwordMatches || fresh.status !== 'ACTIVE') {
    const next = nextStateAfterFailure(
      { failedLoginCount: fresh.failedLoginCount, lockedUntil: fresh.lockedUntil },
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

  const granted = await grantLoginSession(tx, user, {
    email: inputEmail,
    clientIp,
    userAgent: clientUserAgent,
    now,
  });
  return { kind: 'GRANTED', ...granted };
}
