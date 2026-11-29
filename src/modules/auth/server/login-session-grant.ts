import type { TenantTransaction } from '@/server/tenant-transaction';
import { createSessionToken, sessionExpiry } from '@/server/session-token';
import { toSession } from '@/server/session-store';
import { nextStateAfterSuccess } from '@/modules/auth/domain/lockout-rules';

/** Registro de sessão aceito por `toSession` (fonte única da forma). */
type SessionRecord = Parameters<typeof toSession>[0];

export type GrantedLogin = {
  readonly token: string;
  readonly record: SessionRecord;
};

/**
 * Emissão da sessão após credencial aceita (SB-04): cria o token opaco,
 * grava a sessão, reseta o lockout, registra a tentativa bem-sucedida e
 * devolve o registro usado por `toSession`.
 */
export async function grantLoginSession(
  tx: TenantTransaction,
  user: SessionRecord['user'],
  input: {
    readonly email: string;
    readonly clientIp: string;
    readonly userAgent: string | null;
    readonly now: Date;
  },
): Promise<GrantedLogin> {
  const { token, tokenHash } = createSessionToken();
  const expiresAt = sessionExpiry(input.now.getTime());
  const created = await tx.session.create({
    data: {
      userId: user.id,
      tokenHash,
      expiresAt,
      ipAddress: input.clientIp,
      userAgent: input.userAgent,
    },
    select: { id: true, expiresAt: true },
  });

  await tx.user.update({
    where: { id: user.id },
    data: {
      ...nextStateAfterSuccess(),
      lastLoginAt: input.now,
    },
  });
  await tx.loginAttempt.create({
    data: { userId: user.id, email: input.email, succeeded: true, ipAddress: input.clientIp },
  });

  return {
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
