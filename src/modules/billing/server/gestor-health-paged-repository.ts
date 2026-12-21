import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError } from '@/server/errors';
import type { Session } from '@/server/session';
import { aggregatePortfolioHealth } from './gestor-health-aggregator';
import { filterHealthConsumers, filterHealthIntegrators } from './gestor-health-page-filters';
import { loadGestorHealthDataset, queryChargeHealthRows } from './gestor-health-repository';
import type {
  GestorConsumerAttentionDto,
  GestorIntegratorHealthDto,
} from './gestor-health-read-types';

export type GestorHealthTab = 'integradores' | 'clientes';

export type GestorHealthPageInput = {
  readonly tab: GestorHealthTab;
  readonly page?: number;
  readonly pageSize?: number;
  readonly filtro?: string;
  readonly faixa?: string;
  readonly integradorId?: string;
};

export type GestorHealthPageDto = {
  readonly tab: GestorHealthTab;
  readonly updatedAtIso: string;
  readonly integrators: readonly GestorIntegratorHealthDto[];
  readonly consumers: readonly GestorConsumerAttentionDto[];
  readonly totalCount: number;
  readonly page: number;
  readonly pageSize: number;
  readonly totalPages: number;
};

function assertGestorOrSupport(session: Session): void {
  assertAuthorized(session, 'billing:read');
  if (session.role !== 'GESTOR' && session.role !== 'SUPORTE') {
    throw new ForbiddenError('Acesso restrito ao Gestor ou Suporte.');
  }
}

function buildOrgWhere(session: Session, integradorId?: string) {
  return {
    kind: 'PARCEIRA' as const,
    deletedAt: null,
    users: { some: { role: 'INTEGRADOR' as const, deletedAt: null } },
    ...(session.role === 'GESTOR' ? { managerId: session.organizationId } : {}),
    ...(integradorId ? { id: integradorId } : {}),
  };
}

export async function queryGestorHealthPage(
  session: Session,
  input: GestorHealthPageInput,
  now: Date = new Date(),
): Promise<GestorHealthPageDto> {
  assertGestorOrSupport(session);
  const pageSize = Math.min(Math.max(input.pageSize ?? 25, 1), 100);
  const page = Math.max(input.page ?? 1, 1);

  return executeTenantTransaction(session, 'billing:read', async (tx) => {
    if (input.tab === 'integradores' && !input.filtro) {
      const where = buildOrgWhere(session, input.integradorId);
      const [totalCount, integrators] = await Promise.all([
        tx.organization.count({ where }),
        tx.organization.findMany({
          where,
          select: { id: true, name: true, paymentFlow: true, usesAsaas: true },
          orderBy: { name: 'asc' },
          skip: (page - 1) * pageSize,
          take: pageSize,
        }),
      ]);
      const ids = integrators.map((org) => org.id);
      const hasIds = ids.length > 0;
      const [charges, asaasAccounts, closings, openDisputes, consumers] = await Promise.all([
        hasIds ? queryChargeHealthRows(tx, ids) : Promise.resolve([]),
        hasIds
          ? tx.integratorAsaasAccount.findMany({
              where: { organizationId: { in: ids }, deletedAt: null },
              select: { organizationId: true, status: true, lastSyncAt: true },
            })
          : Promise.resolve([]),
        hasIds
          ? tx.closingReport.findMany({
              where: { organizationId: { in: ids }, status: { notIn: ['CANCELADO', 'SUBSTITUIDO'] } },
              select: { organizationId: true, period: true, version: true, status: true, cutoffDate: true, dueDate: true },
              orderBy: [{ period: 'desc' }, { version: 'desc' }],
            })
          : Promise.resolve([]),
        hasIds
          ? tx.closingReportDispute.groupBy({
              by: ['organizationId'],
              where: { organizationId: { in: ids }, status: 'ABERTA' },
              _count: { _all: true },
            })
          : Promise.resolve([]),
        hasIds
          ? tx.consumerAccount.findMany({
              where: { organizationId: { in: ids }, deletedAt: null },
              select: { id: true, name: true, organizationId: true, items: { where: { deletedAt: null }, select: { status: true } } },
            })
          : Promise.resolve([]),
      ]);
      const portfolio = aggregatePortfolioHealth(
        { integrators, charges, asaasAccounts, closings, openDisputes, consumers, unassignedLeadsCount: 0 },
        now,
      );
      return {
        tab: 'integradores', updatedAtIso: portfolio.updatedAtIso, integrators: portfolio.integrators,
        consumers: [], totalCount, page, pageSize, totalPages: Math.max(1, Math.ceil(totalCount / pageSize)),
      };
    }

    const dataset = await loadGestorHealthDataset(tx, session, input.integradorId);
    const portfolio = aggregatePortfolioHealth(dataset, now);
    if (input.tab === 'integradores') {
      const filtered = filterHealthIntegrators(portfolio.integrators, input.filtro, input.integradorId);
      const start = (page - 1) * pageSize;
      return {
        tab: 'integradores', updatedAtIso: portfolio.updatedAtIso,
        integrators: filtered.slice(start, start + pageSize), consumers: [],
        totalCount: filtered.length, page, pageSize, totalPages: Math.max(1, Math.ceil(filtered.length / pageSize)),
      };
    }
    const filtered = filterHealthConsumers(portfolio.consumersInAttention, input.filtro, input.faixa, input.integradorId);
    const start = (page - 1) * pageSize;
    return {
      tab: 'clientes', updatedAtIso: portfolio.updatedAtIso, integrators: [],
      consumers: filtered.slice(start, start + pageSize),
      totalCount: filtered.length, page, pageSize, totalPages: Math.max(1, Math.ceil(filtered.length / pageSize)),
    };
  });
}
