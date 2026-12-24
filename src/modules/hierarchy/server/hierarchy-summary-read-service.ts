import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { INTEGRATOR_ASAAS_EXCLUDED_AUDIT_ACTIONS } from '@/modules/billing/server/integrator-history-types';
import type { Session } from '@/server/session';

export async function listAuditLogs(session: Session) {
  assertAuthorized(session, 'audit:read');

  return executeTenantTransaction(session, 'audit:read', async (tx) => {
    return tx.auditLog.findMany({
      where: { action: { notIn: [...INTEGRATOR_ASAAS_EXCLUDED_AUDIT_ACTIONS] } },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  });
}

export async function countAuditLogs(session: Session): Promise<number> {
  assertAuthorized(session, 'audit:read');

  return executeTenantTransaction(session, 'audit:read', async (tx) => {
    return tx.auditLog.count({
      where: { action: { notIn: [...INTEGRATOR_ASAAS_EXCLUDED_AUDIT_ACTIONS] } },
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
