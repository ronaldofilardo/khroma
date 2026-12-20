import type { TenantTransaction } from '@/server/tenant-transaction';
import type { FaturamentoFilters } from '@/modules/billing/domain/faturamento-types';
import type { Session } from '@/server/session';

export const DEFAULT_CHARGES_PAGE_SIZE = 200;
const MAX_REPORTS = 50;
const MAX_FEE_ENTRIES = 100;

function buildChargeWhere(allowedIds: readonly string[], filters: FaturamentoFilters) {
  return {
    organizationId: { in: [...allowedIds] },
    channel: { not: 'INTEGRADOR_ASAAS' as const },
    deletedAt: null,
    ...(filters.period ? { period: filters.period } : {}),
    ...(filters.chargeStatus?.length ? { status: { in: [...filters.chargeStatus] } } : {}),
    ...(filters.consumerQuery
      ? { consumerAccount: { name: { contains: filters.consumerQuery, mode: 'insensitive' as const } } }
      : {}),
  };
}

export async function queryFaturamentoPanelData(
  tx: TenantTransaction,
  session: Session,
  allowedIds: readonly string[],
  filters: FaturamentoFilters,
) {
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(200, Math.max(1, filters.pageSize ?? DEFAULT_CHARGES_PAGE_SIZE));
  const skip = (page - 1) * pageSize;
  const chargeWhere = buildChargeWhere(allowedIds, filters);

  const [
    organizations,
    rawCharges,
    totalCharges,
    chargeGroups,
    serviceGroups,
    reports,
    feeEntries,
    paidCountRows,
  ] = await Promise.all([
    tx.organization.findMany({
      where: { id: { in: [...allowedIds] } },
      select: { id: true, name: true, managerId: true, manager: { select: { id: true, name: true } } },
    }),
    tx.charge.findMany({
      where: chargeWhere,
      include: {
        consumerAccount: { select: { id: true, name: true } },
        items: { where: { type: 'COMODATO', deletedAt: null }, select: { amount: true } },
      },
      orderBy: [{ consumerAccountId: 'asc' }, { createdAt: 'asc' }],
      take: pageSize,
      skip,
    }),
    tx.charge.count({ where: chargeWhere }),
    tx.charge.groupBy({
      by: ['status'],
      where: chargeWhere,
      _sum: { totalAmount: true },
    }),
    tx.contractItem.groupBy({
      by: ['activationStatus'],
      where: { organizationId: { in: [...allowedIds] }, status: 'LIGADO', deletedAt: null },
      _count: { _all: true },
    }),
    tx.closingReport.findMany({
      where: { organizationId: { in: [...allowedIds] }, ...(filters.period ? { period: filters.period } : {}) },
      include: {
        lines: true,
        disputes: { select: { id: true, status: true, chargedAt: true, complementChargeId: true } },
        complementCharges: {
          orderBy: { createdAt: 'desc' },
          select: { id: true, amount: true, dueDate: true, status: true, paidAt: true },
        },
      },
      orderBy: { generatedAt: 'desc' },
      take: MAX_REPORTS,
    }),
    session.role === 'SUPORTE'
      ? tx.operationalFeeEntry.findMany({
          where: { organizationId: { in: [...allowedIds] } },
          orderBy: { createdAt: 'desc' },
          take: MAX_FEE_ENTRIES,
        })
      : [],
    tx.charge.groupBy({
      by: ['consumerAccountId'],
      where: {
        organizationId: { in: [...allowedIds] },
        channel: { not: 'INTEGRADOR_ASAAS' },
        status: 'PAGA',
        deletedAt: null,
      },
      _count: { _all: true },
    }),
  ]);

  return {
    organizations,
    rawCharges,
    chargeGroups: chargeGroups ?? [],
    serviceGroups: serviceGroups ?? [],
    reports,
    feeEntries,
    paidCountRows: paidCountRows ?? [],
    pagination: {
      page,
      pageSize,
      totalCharges: totalCharges ?? rawCharges.length,
      totalPages: Math.max(1, Math.ceil((totalCharges ?? rawCharges.length) / pageSize)),
    },
  };
}
