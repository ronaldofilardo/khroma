import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';

export interface AcceptanceAuditRecord {
  readonly id: string;
  readonly acceptedAt: string;
  readonly subjectEmail: string;
  readonly userName: string;
  readonly userRole: string;
  readonly organizationName: string;
  readonly documentType: string;
  readonly documentTitle: string;
  readonly documentVersion: string;
  readonly ipAddress: string | null;
  readonly proofHmacShort: string | null;
  readonly hasCommercialSnapshot: boolean;
}

/**
 * Histórico auditável de aceites eletrônicos (exclusivo SUPORTE).
 * Carrega usuários em lote para evitar consultas N+1 (R-50).
 */
export async function listAcceptanceAuditHistory(
  session: Session,
): Promise<AcceptanceAuditRecord[]> {
  assertAuthorized(session, 'compliance:manage');

  return executeTenantTransaction(session, 'compliance:manage', async (tx) => {
    const acceptances = await tx.acceptance.findMany({
      orderBy: { acceptedAt: 'desc' },
      take: 100,
      select: {
        id: true,
        userId: true,
        subjectEmail: true,
        ipAddress: true,
        proofHmac: true,
        snapshotSha256: true,
        acceptedAt: true,
        version: {
          select: {
            version: true,
            document: { select: { type: true, title: true } },
          },
        },
      },
    });

    const userIds = Array.from(
      new Set(acceptances.map((entry) => entry.userId).filter((id): id is string => id !== null)),
    );
    const users =
      userIds.length > 0
        ? await tx.user.findMany({
            where: { id: { in: userIds } },
            select: {
              id: true,
              fullName: true,
              role: true,
              organization: { select: { name: true } },
            },
          })
        : [];
    const usersById = new Map(users.map((user) => [user.id, user]));

    return acceptances.map((entry) => {
      const matchedUser = entry.userId ? usersById.get(entry.userId) : undefined;
      return {
        id: entry.id,
        acceptedAt: entry.acceptedAt.toISOString(),
        subjectEmail: entry.subjectEmail,
        userName: matchedUser?.fullName ?? entry.subjectEmail,
        userRole: matchedUser?.role ?? '—',
        organizationName: matchedUser?.organization.name ?? '—',
        documentType: entry.version.document.type,
        documentTitle: entry.version.document.title,
        documentVersion: entry.version.version,
        ipAddress: entry.ipAddress,
        proofHmacShort: entry.proofHmac ? entry.proofHmac.slice(0, 12) : null,
        hasCommercialSnapshot: entry.snapshotSha256 !== null,
      };
    });
  });
}
