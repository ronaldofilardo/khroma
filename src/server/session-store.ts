import { executeAuthTransaction } from '@/server/tenant-transaction';
import { scopeFromRole, type Session, type UserRole } from '@/server/session';

/**
 * Validação e revogação de sessão no servidor (R-41, SB-04, SB-05).
 *
 * A busca ocorre sob escopo AUTH porque o ator ainda não é conhecido:
 * o token é a única credencial disponível. O escopo AUTH não alcança dado de negócio.
 */

type SessionRecord = {
  id: string;
  expiresAt: Date;
  user: {
    id: string;
    email: string;
    role: UserRole;
    organizationId: string;
  };
};

export async function findSessionByTokenHash(tokenHash: string): Promise<SessionRecord | null> {
  return executeAuthTransaction(async (tx) => {
    const record = await tx.session.findFirst({
      where: {
        tokenHash,
        revokedAt: null,
        expiresAt: { gt: new Date() },
        user: { deletedAt: null, status: 'ACTIVE' },
      },
      select: {
        id: true,
        expiresAt: true,
        user: {
          select: { id: true, email: true, role: true, organizationId: true },
        },
      },
    });
    return record;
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

