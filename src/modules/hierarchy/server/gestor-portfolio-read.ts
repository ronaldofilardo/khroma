import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError } from '@/server/errors';
import type { Session } from '@/server/session';
import { loadXeqmateSignalsByAccounts } from '@/modules/equipment/server/xeqmate-account-signal-read';
import {
  mapPortfolioConsumer,
  type PortfolioConsumerDto,
} from './gestor-portfolio-mapper';

export type { PortfolioConsumerDto };

const MAX_PORTFOLIO_CONSUMERS = 200;

export async function listGestorPortfolioConsumers(
  session: Session,
  filters?: { readonly integratorId?: string; readonly search?: string; readonly limit?: number },
) {
  assertAuthorized(session, 'conta:read');
  const limit = Math.min(Math.max(filters?.limit ?? MAX_PORTFOLIO_CONSUMERS, 1), MAX_PORTFOLIO_CONSUMERS);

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
      return { consumers: [], integrators: [], hasMore: false };
    }

    const targetOrgIds = filters?.integratorId ? [filters.integratorId] : allowedIds;
    const integratorMap = new Map(integrators.map((integ) => [integ.id, integ.name]));

    const rawRecords = await tx.consumerAccount.findMany({
      where: {
        organizationId: { in: targetOrgIds },
        deletedAt: null,
        ...(filters?.search ? { name: { contains: filters.search.trim(), mode: 'insensitive' } } : {}),
      },
      orderBy: { name: 'asc' },
      take: limit + 1,
      include: {
        items: {
          where: { deletedAt: null },
          select: { id: true, serialNumber: true, status: true, activationStatus: true },
        },
        charges: {
          where: { deletedAt: null },
          select: { id: true, status: true },
          orderBy: { dueDate: 'desc' },
          take: 1,
        },
      },
    });

    const hasMore = rawRecords.length > limit;
    const records = hasMore ? rawRecords.slice(0, limit) : rawRecords;

    const signalMap = await loadXeqmateSignalsByAccounts(
      tx,
      records.map((rec) => ({
        id: rec.id,
        organizationId: rec.organizationId,
        activeLicenseCount: rec.items.filter(
          (entry) => entry.status === 'LIGADO' && entry.activationStatus === 'ATIVO',
        ).length,
      })),
    );

    const consumers = records.map((record) => mapPortfolioConsumer(record, integratorMap, signalMap));
    return { consumers, integrators, hasMore };
  });
}
