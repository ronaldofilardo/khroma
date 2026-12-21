import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import type { IntegratorAsaasRawStatus } from '@/modules/billing/domain/gestor-asaas-status-rules';
import type { GestorChargeHealthRow } from './gestor-health-read-types';

export type GestorHealthDataset = {
  readonly integrators: readonly {
    readonly id: string;
    readonly name: string;
    readonly paymentFlow: string | null;
    readonly usesAsaas: boolean;
  }[];
  readonly charges: readonly GestorChargeHealthRow[];
  readonly asaasAccounts: readonly {
    readonly organizationId: string;
    readonly status: IntegratorAsaasRawStatus;
    readonly lastSyncAt: Date | null;
  }[];
  readonly closings: readonly {
    readonly organizationId: string;
    readonly period: string;
    readonly version: number;
    readonly status: string;
    readonly cutoffDate: Date | null;
    readonly dueDate: Date | null;
  }[];
  readonly openDisputes: readonly {
    readonly organizationId: string;
    readonly _count: { readonly _all: number };
  }[];
  readonly consumers: readonly {
    readonly id: string;
    readonly name: string;
    readonly organizationId: string;
    readonly items: readonly { readonly status: string }[];
  }[];
  readonly unassignedLeadsCount: number;
};

export async function queryChargeHealthRows(
  tx: TenantTransaction,
  organizationIds?: readonly string[],
): Promise<GestorChargeHealthRow[]> {
  if (organizationIds && organizationIds.length === 0) return [];
  const arg = organizationIds ? [...organizationIds] : null;
  return tx.$queryRaw<GestorChargeHealthRow[]>`
    SELECT
      id, organization_id AS "organizationId", consumer_account_id AS "consumerAccountId",
      channel::text AS channel, status::text AS status, period,
      due_date AS "dueDate", paid_at AS "paidAt",
      installment_number AS "installmentNumber", total_installments AS "totalInstallments",
      installment_label AS "installmentLabel", settlement_source::text AS "settlementSource",
      last_synced_at AS "lastSyncedAt", created_at AS "createdAt"
    FROM public.list_gestor_charge_health(${arg}::uuid[])
  `;
}

async function countUnassignedLeads(tx: TenantTransaction, session: Session): Promise<number> {
  if (session.role === 'SUPORTE') {
    return tx.lead.count({ where: { status: { in: ['NEW', 'UNROUTED'] } } });
  }
  const dddRoutes = await tx.dddRoute.findMany({
    where: { responsibleOrgId: session.organizationId, active: true },
    select: { ddd: true },
  });
  const activeDdds = dddRoutes.map((route) => route.ddd);
  const whereClause =
    activeDdds.length > 0
      ? {
          OR: [
            { assignedOrgId: session.organizationId, status: 'NEW' as const },
            { status: 'UNROUTED' as const, ddd: { in: activeDdds } },
          ],
        }
      : { assignedOrgId: session.organizationId, status: 'NEW' as const };
  return tx.lead.count({ where: whereClause });
}

export async function loadGestorHealthDataset(
  tx: TenantTransaction,
  session: Session,
  filterIntegratorId?: string,
): Promise<GestorHealthDataset> {
  const integrators = await tx.organization.findMany({
    where: {
      kind: 'PARCEIRA',
      deletedAt: null,
      users: { some: { role: 'INTEGRADOR', deletedAt: null } },
      ...(session.role === 'GESTOR' ? { managerId: session.organizationId } : {}),
      ...(filterIntegratorId ? { id: filterIntegratorId } : {}),
    },
    select: { id: true, name: true, paymentFlow: true, usesAsaas: true },
    orderBy: { name: 'asc' },
  });
  const integratorIds = integrators.map((integ) => integ.id);
  const hasIds = integratorIds.length > 0;
  const [charges, asaasAccounts, closings, openDisputes, consumers, unassignedLeadsCount] =
    await Promise.all([
      hasIds ? queryChargeHealthRows(tx, integratorIds) : Promise.resolve([]),
      hasIds
        ? tx.integratorAsaasAccount.findMany({
            where: { organizationId: { in: integratorIds }, deletedAt: null },
            select: { organizationId: true, status: true, lastSyncAt: true },
          })
        : Promise.resolve([]),
      hasIds
        ? tx.closingReport.findMany({
            where: { organizationId: { in: integratorIds }, status: { notIn: ['CANCELADO', 'SUBSTITUIDO'] } },
            select: { organizationId: true, period: true, version: true, status: true, cutoffDate: true, dueDate: true },
            orderBy: [{ period: 'desc' }, { version: 'desc' }],
          })
        : Promise.resolve([]),
      hasIds
        ? tx.closingReportDispute.groupBy({
            by: ['organizationId'],
            where: { organizationId: { in: integratorIds }, status: 'ABERTA' },
            _count: { _all: true },
          })
        : Promise.resolve([]),
      hasIds
        ? tx.consumerAccount.findMany({
            where: { organizationId: { in: integratorIds }, deletedAt: null },
            select: { id: true, name: true, organizationId: true, items: { where: { deletedAt: null }, select: { status: true } } },
          })
        : Promise.resolve([]),
      filterIntegratorId ? Promise.resolve(0) : countUnassignedLeads(tx, session),
    ]);
  return { integrators, charges, asaasAccounts, closings, openDisputes, consumers, unassignedLeadsCount };
}
