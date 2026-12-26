import type { TenantTransaction } from '@/server/tenant-transaction';
import type { ConsolidatedServiceRowDto } from './consolidated-overview-types';

type ServiceStatusCounts = {
  activeCount: number;
  awaitingPaymentCount: number;
  awaitingLocationCount: number;
  blockedCount: number;
  deactivatedCount: number;
};

function createEmptyCounts(): ServiceStatusCounts {
  return {
    activeCount: 0,
    awaitingPaymentCount: 0,
    awaitingLocationCount: 0,
    blockedCount: 0,
    deactivatedCount: 0,
  };
}

function addStatusCount(counts: ServiceStatusCounts, status: string, amount: number): void {
  switch (status) {
    case 'ATIVO':
      counts.activeCount += amount;
      return;
    case 'AGUARDANDO_PAGAMENTO':
      counts.awaitingPaymentCount += amount;
      return;
    case 'AGUARDANDO_LOCALIZACAO':
      counts.awaitingLocationCount += amount;
      return;
    case 'BLOQUEADO':
      counts.blockedCount += amount;
      return;
    case 'DESATIVADO':
      counts.deactivatedCount += amount;
      return;
    default:
      return;
  }
}

type ServiceScopeFilter =
  | { readonly kind: 'ALL' }
  | { readonly kind: 'GESTOR'; readonly managerOrgId: string }
  | { readonly kind: 'INTEGRADOR'; readonly organizationId: string };

async function resolveScopeOrgFilter(
  tx: TenantTransaction,
  scope: ServiceScopeFilter,
): Promise<{ readonly skip: true } | { readonly skip: false; readonly orgIds?: readonly string[] }> {
  if (scope.kind === 'INTEGRADOR') return { skip: false, orgIds: [scope.organizationId] };
  if (scope.kind === 'GESTOR') {
    const orgs = await tx.organization.findMany({
      where: { managerId: scope.managerOrgId, deletedAt: null },
      select: { id: true },
    });
    if (orgs.length === 0) return { skip: true };
    return { skip: false, orgIds: orgs.map((org) => org.id) };
  }
  return { skip: false };
}

export async function queryConsolidatedServicesTx(
  tx: TenantTransaction,
  scope: ServiceScopeFilter = { kind: 'ALL' },
): Promise<ConsolidatedServiceRowDto[]> {
  const [services, scopeFilter] = await Promise.all([
    tx.product.findMany({
      where: { deletedAt: null, active: true, isHardware: false },
      orderBy: [{ code: 'asc' }, { name: 'asc' }],
      select: { id: true, code: true, name: true },
    }),
    resolveScopeOrgFilter(tx, scope),
  ]);

  const groupedContracts = scopeFilter.skip
    ? []
    : await tx.contractItem.groupBy({
        by: ['productId', 'activationStatus'],
        where: {
          deletedAt: null,
          productId: { not: null },
          product: { isHardware: false, active: true, deletedAt: null },
          ...(scopeFilter.orgIds ? { organizationId: { in: [...scopeFilter.orgIds] } } : {}),
        },
        _count: { _all: true },
      });

  const countsByProduct = new Map<string, ServiceStatusCounts>();
  for (const row of groupedContracts) {
    if (!row.productId) continue;
    const current = countsByProduct.get(row.productId) ?? createEmptyCounts();
    addStatusCount(current, row.activationStatus, row._count._all);
    countsByProduct.set(row.productId, current);
  }

  return services.map((service) => {
    const counts = countsByProduct.get(service.id) ?? createEmptyCounts();
    const totalCount =
      counts.activeCount +
      counts.awaitingPaymentCount +
      counts.awaitingLocationCount +
      counts.blockedCount +
      counts.deactivatedCount;
    return {
      productId: service.id,
      productCode: service.code,
      productName: service.name,
      ...counts,
      totalCount,
    };
  });
}
