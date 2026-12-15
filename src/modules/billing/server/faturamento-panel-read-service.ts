import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError } from '@/server/errors';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { toNumber } from '@/modules/billing/server/amount';
import { computeHealthSummary } from '@/modules/billing/domain/faturamento-summary-rules';
import {
  assembleHierarchy,
  toPaidCountMap,
} from '@/modules/billing/server/faturamento-hierarchy-builder';
import { resolveAllowedIntegratorIds } from '@/modules/billing/server/faturamento-panel-scope';
import { getFaturamentoDistribution } from '@/modules/billing/server/faturamento-distribution-service';
import type { FaturamentoFilters } from '@/modules/billing/domain/faturamento-types';
import type { Session } from '@/server/session';

export async function listFaturamentoPanel(session: Session, filters: FaturamentoFilters = {}) {
  assertAuthorized(session, 'billing:read');
  if (!['SUPORTE', 'GESTOR', 'INTEGRADOR'].includes(session.scope)) {
    throw new ForbiddenError('Acesso restrito ao painel de faturamento.');
  }

  return executeTenantTransaction(session, 'billing:read', async (tx) => {
    const allowedIds = await resolveAllowedIntegratorIds(tx, session, filters);

    const [organizations, rawCharges, allServices, reports, feeEntries, paidCountRows] =
      await Promise.all([
        tx.organization.findMany({
          where: { id: { in: allowedIds } },
          select: { id: true, name: true, managerId: true, manager: { select: { id: true, name: true } } },
        }),
        tx.charge.findMany({
          where: {
            organizationId: { in: allowedIds },
            deletedAt: null,
            ...(filters.period ? { period: filters.period } : {}),
            ...(filters.chargeStatus?.length ? { status: { in: [...filters.chargeStatus] } } : {}),
            ...(filters.consumerQuery
              ? { consumerAccount: { name: { contains: filters.consumerQuery, mode: 'insensitive' } } }
              : {}),
          },
          include: {
            consumerAccount: { select: { id: true, name: true } },
            items: { where: { type: 'COMODATO', deletedAt: null }, select: { amount: true } },
          },
          orderBy: [{ consumerAccountId: 'asc' }, { createdAt: 'asc' }],
        }),
        tx.contractItem.findMany({
          where: { organizationId: { in: allowedIds }, status: 'LIGADO', deletedAt: null },
          select: { id: true, activationStatus: true },
        }),
        tx.closingReport.findMany({
          where: { organizationId: { in: allowedIds }, ...(filters.period ? { period: filters.period } : {}) },
          include: {
            lines: true,
            disputes: {
              select: { id: true, status: true, chargedAt: true, complementChargeId: true },
            },
            complementCharges: {
              orderBy: { createdAt: 'desc' },
              select: { id: true, amount: true, dueDate: true, status: true, paidAt: true },
            },
          },
          orderBy: { generatedAt: 'desc' },
        }),
        session.role === 'SUPORTE'
          ? tx.operationalFeeEntry.findMany({
              where: { organizationId: { in: allowedIds } },
              orderBy: { createdAt: 'desc' },
            })
          : [],
        tx.charge.groupBy({
          by: ['consumerAccountId'],
          where: { organizationId: { in: allowedIds }, status: 'PAGA', deletedAt: null },
          _count: { _all: true },
        }),
      ]);

    const isSuporte = session.role === 'SUPORTE';
    const chargesSummary = rawCharges.map((charge) => ({
      status: charge.status,
      totalAmount: toNumber(charge.totalAmount),
    }));
    const summary = computeHealthSummary({ charges: chargesSummary, contractServices: allServices });
    const hierarchy = assembleHierarchy(
      organizations,
      rawCharges,
      isSuporte,
      toPaidCountMap(paidCountRows),
    );
    const orgNames = Object.fromEntries(organizations.map((org) => [org.id, org.name]));
    const distribution = await getFaturamentoDistribution(
      tx,
      session,
      reports,
      rawCharges,
      filters.period,
    );

    return { summary, hierarchy, reports, feeEntries, orgNames, distribution, scope: session.scope };
  });
}
