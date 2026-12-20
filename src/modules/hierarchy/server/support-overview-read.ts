import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError } from '@/server/errors';
import {
  aggregateSupportRegions,
  type SupportRegionRow,
} from '@/modules/hierarchy/domain/support-overview-rules';
import { extractPhoneDdd } from '@/modules/hierarchy/domain/ddd-region-rules';
import { buildOrgStatsMaps } from '@/modules/hierarchy/server/support-overview-stats';
import {
  mapSupportConsumerRow,
  type SupportConsumerRow,
} from '@/modules/hierarchy/server/support-overview-mapper';
import { loadXeqmateSignalsByAccounts } from '@/modules/equipment/server/xeqmate-account-signal-read';
import type { Session } from '@/server/session';

interface SupportOverviewDto {
  readonly regions: readonly SupportRegionRow[];
  readonly consumers: readonly SupportConsumerRow[];
}

/** Visão geral do SUPORTE: produção por região (DDD) e consumidores com produto, licença, valor e GPS. */
export async function getSupportOverview(
  session: Session,
  filters?: { readonly ddd?: string; readonly search?: string },
): Promise<SupportOverviewDto> {
  assertAuthorized(session, 'organization:read');
  if (session.role !== 'SUPORTE') {
    throw new ForbiddenError('Visão geral exclusiva do SUPORTE.');
  }

  return executeTenantTransaction(session, 'organization:read', async (tx) => {
    const [integrators, consumerCounts, itemCounts, chargeSums] = await Promise.all([
      tx.organization.findMany({
        where: { kind: 'PARCEIRA', deletedAt: null, users: { some: { role: 'INTEGRADOR', deletedAt: null } } },
        select: { id: true, name: true, phone: true, manager: { select: { name: true } } },
      }),
      tx.consumerAccount.groupBy({ by: ['organizationId'], where: { deletedAt: null }, _count: { _all: true } }),
      tx.contractItem.groupBy({
        by: ['organizationId', 'status'],
        where: { deletedAt: null },
        _count: { _all: true },
      }),
      tx.charge.groupBy({
        by: ['organizationId'],
        where: { deletedAt: null, channel: { not: 'INTEGRADOR_ASAAS' } },
        _sum: { totalAmount: true },
      }),
    ]);

    const regions = aggregateSupportRegions(
      integrators,
      buildOrgStatsMaps({ consumerCounts, itemCounts, chargeSums }),
    );
    const dddFilter = filters?.ddd?.trim();
    const filteredOrgIds = dddFilter
      ? integrators.filter((org) => extractPhoneDdd(org.phone) === dddFilter).map((org) => org.id)
      : undefined;

    const accountRows = await tx.consumerAccount.findMany({
      where: {
        deletedAt: null,
        ...(filteredOrgIds ? { organizationId: { in: filteredOrgIds } } : {}),
        ...(filters?.search ? { name: { contains: filters.search.trim(), mode: 'insensitive' } } : {}),
      },
      take: 50,
      orderBy: { name: 'asc' },
      include: {
        items: { where: { deletedAt: null }, include: { product: { select: { name: true } } } },
        charges: {
          where: { deletedAt: null, channel: { not: 'INTEGRADOR_ASAAS' } },
          orderBy: { dueDate: 'desc' },
          take: 1,
          select: { totalAmount: true, status: true },
        },
      },
    });

    const orgMap = new Map(integrators.map((org) => [org.id, org]));
    const signalMap = await loadXeqmateSignalsByAccounts(
      tx,
      accountRows.map((account) => ({
        id: account.id,
        organizationId: account.organizationId,
        activeLicenseCount: account.items.filter((entry) => entry.status === 'LIGADO' && entry.activationStatus === 'ATIVO').length,
      })),
    );
    return {
      regions,
      consumers: accountRows.map((account) => mapSupportConsumerRow(account, orgMap, signalMap.get(account.id))),
    };
  });
}
