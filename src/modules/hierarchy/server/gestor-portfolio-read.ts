import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError } from '@/server/errors';
import type { Session } from '@/server/session';
import { loadXeqmateSignalsByAccounts } from '@/modules/equipment/server/xeqmate-account-signal-read';
import { queryChargeHealthRows } from '@/modules/billing/server/gestor-health-repository';
import { pickLatestChargeByConsumer } from './gestor-integrator-overview-mapper';
import { mapPortfolioConsumer, type PortfolioConsumerDto } from './gestor-portfolio-mapper';

export type { PortfolioConsumerDto };

const DEFAULT_PAGE_SIZE = 50;
const MAX_PAGE_SIZE = 200;

type GestorPortfolioFilters = {
  readonly integratorId?: string;
  readonly search?: string;
  readonly page?: number;
  readonly pageSize?: number;
  readonly limit?: number;
};

function sanitizePositiveInt(raw: number | undefined, fallback: number): number {
  return typeof raw === 'number' && Number.isFinite(raw) ? Math.max(Math.trunc(raw), 1) : fallback;
}

export async function listGestorPortfolioConsumers(session: Session, filters?: GestorPortfolioFilters) {
  assertAuthorized(session, 'conta:read');
  const page = sanitizePositiveInt(filters?.page, 1);
  const pageSize = Math.min(sanitizePositiveInt(filters?.pageSize ?? filters?.limit, DEFAULT_PAGE_SIZE), MAX_PAGE_SIZE);

  return executeTenantTransaction(session, 'conta:read', async (tx) => {
    const integrators = await tx.organization.findMany({
      where: { managerId: session.organizationId, deletedAt: null },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });
    const allowedIds = integrators.map((integ) => integ.id);
    if (filters?.integratorId && !allowedIds.includes(filters.integratorId)) {
      throw new ForbiddenError('Integrador fora da sua carteira.');
    }
    if (allowedIds.length === 0) {
      return { consumers: [], integrators: [], consumerCountsByIntegrator: {} as Record<string, number>, hasMore: false, totalCount: 0, page, pageSize, totalPages: 1 };
    }

    const targetOrgIds = filters?.integratorId ? [filters.integratorId] : allowedIds;
    const whereClause = {
      organizationId: { in: targetOrgIds },
      deletedAt: null,
      ...(filters?.search ? { name: { contains: filters.search.trim(), mode: 'insensitive' as const } } : {}),
    };
    const [records, totalCount, groupedCounts] = await Promise.all([
      tx.consumerAccount.findMany({
        where: whereClause,
        orderBy: { name: 'asc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          items: { where: { deletedAt: null }, select: { id: true, serialNumber: true, status: true, activationStatus: true } },
        },
      }),
      tx.consumerAccount.count({ where: whereClause }),
      tx.consumerAccount.groupBy({ by: ['organizationId'], where: whereClause, _count: { _all: true } }),
    ]);

    const integratorMap = new Map(integrators.map((integ) => [integ.id, integ.name]));
    const consumerCountsByIntegrator = Object.fromEntries(groupedCounts.map((row) => [row.organizationId, row._count._all]));
    const [signalMap, chargeRows] = await Promise.all([
      loadXeqmateSignalsByAccounts(
        tx,
        records.map((rec) => ({
          id: rec.id,
          organizationId: rec.organizationId,
          activeLicenseCount: rec.items.filter((entry) => entry.status === 'LIGADO' && entry.activationStatus === 'ATIVO').length,
        })),
      ),
      records.length > 0 ? queryChargeHealthRows(tx, targetOrgIds) : Promise.resolve([]),
    ]);
    const latestChargeMap = pickLatestChargeByConsumer(chargeRows);
    const totalPages = Math.max(Math.ceil(totalCount / pageSize), 1);
    return {
      consumers: records.map((record) => mapPortfolioConsumer(record, integratorMap, signalMap, latestChargeMap)),
      integrators,
      consumerCountsByIntegrator,
      hasMore: page < totalPages,
      totalCount,
      page,
      pageSize,
      totalPages,
    };
  });
}
