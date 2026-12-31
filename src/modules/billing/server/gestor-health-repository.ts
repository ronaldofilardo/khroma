import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import type { IntegratorAsaasRawStatus } from '@/modules/billing/domain/gestor-asaas-status-rules';
import type { GestorChargeHealthRow } from './gestor-health-read-types';

export type GestorHealthSlices = {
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
  readonly activeAccessBlocks: readonly {
    readonly organizationId: string;
    readonly reason: string;
  }[];
};

export type GestorHealthDataset = GestorHealthSlices & {
  readonly integrators: readonly {
    readonly id: string;
    readonly name: string;
    readonly paymentFlow: string | null;
    readonly usesAsaas: boolean;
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
      channel::text AS channel, status::text AS status, split::text AS split, period,
      due_date AS "dueDate", paid_at AS "paidAt",
      boleto_sent_at AS "boletoSentAt", integrator_reported_paid_at AS "integratorReportedPaidAt",
      installment_number AS "installmentNumber", total_installments AS "totalInstallments",
      installment_label AS "installmentLabel", settlement_source::text AS "settlementSource",
      last_synced_at AS "lastSyncedAt", created_at AS "createdAt"
    FROM public.list_gestor_charge_health(${arg}::uuid[])
  `;
}

export async function loadIntegratorsHealthSlices(
  tx: TenantTransaction,
  integratorIds: readonly string[],
): Promise<GestorHealthSlices> {
  if (integratorIds.length === 0) {
    return { charges: [], asaasAccounts: [], closings: [], openDisputes: [], consumers: [], activeAccessBlocks: [] };
  }
  const ids = [...integratorIds];
  const [charges, asaasAccounts, closings, openDisputes, consumers, activeAccessBlocks] = await Promise.all([
    queryChargeHealthRows(tx, ids),
    tx.integratorAsaasAccount.findMany({
      where: { organizationId: { in: ids }, deletedAt: null },
      select: { organizationId: true, status: true, lastSyncAt: true },
    }),
    tx.closingReport.findMany({
      where: { organizationId: { in: ids }, status: { notIn: ['CANCELADO', 'SUBSTITUIDO'] } },
      select: { organizationId: true, period: true, version: true, status: true, cutoffDate: true, dueDate: true },
      orderBy: [{ period: 'desc' }, { version: 'desc' }],
    }),
    tx.closingReportDispute.groupBy({
      by: ['organizationId'],
      where: { organizationId: { in: ids }, status: 'ABERTA' },
      _count: { _all: true },
    }),
    tx.consumerAccount.findMany({
      where: { organizationId: { in: ids }, deletedAt: null },
      select: { id: true, name: true, organizationId: true, items: { where: { deletedAt: null }, select: { status: true } } },
    }),
    tx.accessBlock.findMany({
      where: { organizationId: { in: ids }, scope: 'INTEGRADOR', endedAt: null },
      select: { organizationId: true, reason: true },
      orderBy: { startedAt: 'desc' },
    }),
  ]);
  return { charges, asaasAccounts, closings, openDisputes, consumers, activeAccessBlocks };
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
  const [slices, unassignedLeadsCount] = await Promise.all([
    loadIntegratorsHealthSlices(tx, integrators.map((integ) => integ.id)),
    filterIntegratorId ? Promise.resolve(0) : countUnassignedLeads(tx, session),
  ]);
  return { integrators, ...slices, unassignedLeadsCount };
}
