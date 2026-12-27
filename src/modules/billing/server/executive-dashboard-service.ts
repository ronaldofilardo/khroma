import { buildCfoAlerts } from '@/modules/billing/domain/cfo-health-rules';
import { roundAmount } from '@/modules/billing/domain/decimal-rules';
import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError } from '@/server/errors';
import type { Session } from '@/server/session';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import {
  queryDistributionSplitAndMarginsTx,
  queryReportMetricsTx,
} from './executive-dashboard-repository';
import {
  queryComodatoExecutiveTx,
  querySimulatorDefaultsTx,
} from './executive-comodato-repository';
import { querySimulatorCatalogTx } from './executive-simulator-catalog-repository';
import type { ExecutiveDashboardData } from './executive-dashboard-types';

const MS_PER_DAY = 86_400_000;

export async function getExecutiveDashboardData(
  session: Session,
  period: string,
  referenceDate = new Date(),
): Promise<ExecutiveDashboardData> {
  if (session.role !== 'SUPORTE') {
    throw new ForbiddenError('Acesso exclusivo ao SUPORTE.');
  }
  assertAuthorized(session, 'billing:executive:read');

  return executeTenantTransaction(session, 'billing:executive:read', async (tx) => {
    const [reportMetrics, splitData, comodatoData, simulatorDefaults, simulatorCatalog] = await Promise.all([
      queryReportMetricsTx(tx, period),
      queryDistributionSplitAndMarginsTx(tx, period),
      queryComodatoExecutiveTx(tx, referenceDate),
      querySimulatorDefaultsTx(tx),
      querySimulatorCatalogTx(tx),
    ]);

    const urgentThresholdMs = referenceDate.getTime() + 7 * MS_PER_DAY;
    const urgentCount = comodatoData.urgentWithdrawals.filter(
      (entry) => new Date(entry.returnDeadlineAt).getTime() <= urgentThresholdMs,
    ).length;

    const supportNetRevenue = roundAmount(
      splitData.revenueSplit.supportAmount + reportMetrics.operationalFeeNet,
    );

    const alerts = buildCfoAlerts({
      overdueOver30Amount: comodatoData.overdueOver30Amount,
      totalOpenReceivable: comodatoData.totalOpenReceivable,
      heldDisputeAmount: reportMetrics.heldDisputeAmount,
      openDisputeCount: reportMetrics.openDisputeCount,
      urgentWithdrawalCount: urgentCount,
    });

    return {
      period,
      kpis: {
        supportNetRevenue,
        serviceMrr: splitData.revenueSplit.grossLicenses,
        comodatoMonthlyRevenue: comodatoData.comodatoMonthlyRevenue,
        overdueOver30Amount: comodatoData.overdueOver30Amount,
        operationalFeeNet: reportMetrics.operationalFeeNet,
        heldDisputeAmount: reportMetrics.heldDisputeAmount,
        openDisputeCount: reportMetrics.openDisputeCount,
        interestAndFinesAmount: reportMetrics.interestAndFinesAmount,
        openPurchaseOrdersCount: comodatoData.openPurchaseOrdersCount,
      },
      inventoryCounts: comodatoData.inventoryCounts,
      revenueSplit: splitData.revenueSplit,
      cashVsAccrual: reportMetrics.cashVsAccrual,
      agingBuckets: comodatoData.agingBuckets,
      serviceMargins: splitData.serviceMargins,
      urgentWithdrawals: comodatoData.urgentWithdrawals,
      alerts,
      simulatorDefaults,
      simulatorCatalog,
    };
  });
}
