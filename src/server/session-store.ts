import { executeAuthTransaction } from '@/server/tenant-transaction';
import { scopeFromRole, type Session, type UserRole } from '@/server/session';
import {
  SESSION_ABSOLUTE_TTL_MS,
  SESSION_REFRESH_THRESHOLD_MS,
  sessionExpiry,
} from '@/server/session-token';

/**
 * Validação e revogação de sessão no servidor (R-41, SB-04, SB-05).
 *
 * A busca ocorre sob escopo AUTH porque o ator ainda não é conhecido:
 * o token é a única credencial disponível. O escopo AUTH não alcança dado de negócio.
 */

export type FindSessionOptions = {
  /** Quando false, valida sem renovar expiresAt (ex.: polling de notificações e /academy). */
  readonly touchSession?: boolean;
};

type SessionRecord = {
  id: string;
  expiresAt: Date;
  createdAt?: Date;
  user: {
    id: string;
    email: string;
    role: UserRole;
    organizationId: string;
  };
};

export async function findSessionByTokenHash(
  tokenHash: string,
  options?: FindSessionOptions,
): Promise<SessionRecord | null> {
  return executeAuthTransaction(async (tx) => {
    const now = new Date();
    const record = await tx.session.findFirst({
      where: {
        tokenHash,
        revokedAt: null,
        expiresAt: { gt: now },
        createdAt: { gt: new Date(now.getTime() - SESSION_ABSOLUTE_TTL_MS) },
        user: { deletedAt: null, status: 'ACTIVE' },
      },
      select: {
        id: true,
        expiresAt: true,
        createdAt: true,
        user: {
          select: { id: true, email: true, role: true, organizationId: true },
        },
      },
    });
    if (record === null) return null;

    const refreshedExpiresAt = sessionExpiry(now.getTime());
    const shouldRefresh =
      options?.touchSession !== false &&
      refreshedExpiresAt.getTime() - record.expiresAt.getTime() >= SESSION_REFRESH_THRESHOLD_MS;
    if (!shouldRefresh) return record;

    await tx.session.update({
      where: { id: record.id },
      data: { expiresAt: refreshedExpiresAt },
    });
    return { ...record, expiresAt: refreshedExpiresAt };
  });
}

export function toSession(record: SessionRecord): Session {
  return {
    sessionId: record.id,
    userId: record.user.id,
    organizationId: record.user.organizationId,
    role: record.user.role,
    scope: scopeFromRole(record.user.role),
    email: record.user.email,
    expiresAt: record.expiresAt,
  };
}

/**
 * Revoga a sessão no servidor antes de limpar o cookie (SB-05).
 * Sessão revogada é rejeitada em toda requisição posterior, mesmo dentro da validade.
 */
export async function revokeSessionByTokenHash(tokenHash: string): Promise<boolean> {
  return executeAuthTransaction(async (tx) => {
    const result = await tx.session.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return result.count === 1;
  });
}

