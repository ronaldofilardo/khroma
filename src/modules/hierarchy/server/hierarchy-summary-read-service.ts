import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';

export async function listAuditLogs(session: Session) {
  assertAuthorized(session, 'audit:read');

  return executeTenantTransaction(session, 'audit:read', async (tx) => {
    return tx.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  });
}

export async function listActivePartners(session: Session) {
  assertAuthorized(session, 'organization:read');

  return executeTenantTransaction(session, 'organization:read', async (tx) => {
    return tx.organization.findMany({
      where: { kind: 'PARCEIRA', deletedAt: null },
      select: { id: true, name: true, isDistributor: true },
      orderBy: { name: 'asc' },
    });
  });
}

export async function getOrganizationHeaderInfo(
  session: Session,
): Promise<{ name: string; isDistributor: boolean } | null> {
  return executeTenantTransaction(session, 'organization:read', async (tx) => {
    return tx.organization.findUnique({
      where: { id: session.organizationId },
      select: { name: true, isDistributor: true },
    });
  });
}
