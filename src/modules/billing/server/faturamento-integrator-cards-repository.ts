import type { Prisma } from '@prisma/client';
import type { TenantTransaction } from '@/server/tenant-transaction';

export interface IntegratorCardsWhere {
  readonly nameContains?: string;
  readonly documentHash?: string;
  readonly managerId?: string | null;
  readonly settlementDay?: number | null;
}

export async function queryIntegratorCardsRaw(
  tx: TenantTransaction,
  period: string,
  filter: IntegratorCardsWhere,
) {
  const orgWhere: Prisma.OrganizationWhereInput = {
    kind: 'PARCEIRA',
    deletedAt: null,
    users: { some: { role: 'INTEGRADOR', deletedAt: null } },
    ...(filter.nameContains ? { name: { contains: filter.nameContains, mode: 'insensitive' } } : {}),
    ...(filter.documentHash ? { documentHash: filter.documentHash } : {}),
    ...(filter.managerId !== undefined ? { managerId: filter.managerId } : {}),
    ...(filter.settlementDay !== undefined ? { settlementDay: filter.settlementDay } : {}),
  };

  const [integrators, managers] = await Promise.all([
    tx.organization.findMany({
      where: orgWhere,
      select: {
        id: true,
        name: true,
        managerId: true,
        inCustody: true,
        settlementDay: true,
        manager: { select: { id: true, name: true } },
        users: {
          where: { deletedAt: null },
          select: { id: true, fullName: true, email: true, role: true, status: true },
        },
      },
      orderBy: { name: 'asc' },
    }),
    tx.organization.findMany({
      where: {
        kind: 'PARCEIRA',
        deletedAt: null,
        users: { some: { role: 'GESTOR', deletedAt: null } },
      },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  const integratorIds = integrators.map((org) => org.id);
  if (integratorIds.length === 0) {
    return { integrators, managers, blocks: [], openCharges: [], paidCounts: [], reports: [] };
  }

  const [blocks, openCharges, paidCounts, reports] = await Promise.all([
    tx.accessBlock.findMany({
      where: { organizationId: { in: integratorIds }, scope: 'INTEGRADOR', endedAt: null },
      select: { organizationId: true },
    }),
    tx.charge.findMany({
      where: {
        organizationId: { in: integratorIds },
        channel: { not: 'INTEGRADOR_ASAAS' },
        status: 'EMITIDA',
        deletedAt: null,
      },
      select: {
        id: true,
        organizationId: true,
        consumerAccountId: true,
        status: true,
        split: true,
        boletoSentAt: true,
        integratorReportedPaidAt: true,
        confirmedBy: true,
      },
    }),
    tx.charge.groupBy({
      by: ['consumerAccountId'],
      where: {
        organizationId: { in: integratorIds },
        channel: { not: 'INTEGRADOR_ASAAS' },
        status: 'PAGA',
        deletedAt: null,
      },
      _count: { _all: true },
    }),
    tx.closingReport.findMany({
      where: { organizationId: { in: integratorIds }, period, status: { not: 'SUBSTITUIDO' } },
      orderBy: { version: 'desc' },
      select: {
        id: true,
        organizationId: true,
        period: true,
        version: true,
        status: true,
        cutoffDate: true,
        dueDate: true,
        totalAmount: true,
        heldAmount: true,
        disputes: { where: { status: 'ABERTA' }, select: { id: true } },
      },
    }),
  ]);

  return { integrators, managers, blocks, openCharges, paidCounts, reports };
}
