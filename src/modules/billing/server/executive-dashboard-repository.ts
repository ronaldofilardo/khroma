import type { TenantTransaction } from '@/server/tenant-transaction';
import { roundAmount, toNumber } from '@/modules/billing/domain/decimal-rules';
import type {
  ExecutiveCashAccrualPoint,
  ExecutiveRevenueSplit,
  ExecutiveServiceMarginRow,
} from './executive-dashboard-types';

const EXCLUDED_REPORT_STATUSES = ['SUBSTITUIDO', 'CANCELADO'] as const;

export function buildRecentPeriods(activePeriod: string, totalMonths = 6): string[] {
  const [yearStr, monthStr] = activePeriod.split('-');
  const baseDate = new Date(Date.UTC(Number(yearStr), Number(monthStr) - 1, 1));
  const periods: string[] = [];
  for (let offset = totalMonths - 1; offset >= 0; offset -= 1) {
    const target = new Date(Date.UTC(baseDate.getUTCFullYear(), baseDate.getUTCMonth() - offset, 1));
    const year = target.getUTCFullYear();
    const month = String(target.getUTCMonth() + 1).padStart(2, '0');
    periods.push(`${year}-${month}`);
  }
  return periods;
}

export async function queryReportMetricsTx(tx: TenantTransaction, activePeriod: string) {
  const periods = buildRecentPeriods(activePeriod, 6);
  const [reports, disputesCount, feeEntries] = await Promise.all([
    tx.closingReport.findMany({
      where: {
        period: { in: periods },
        status: { notIn: [...EXCLUDED_REPORT_STATUSES] },
      },
      select: {
        period: true,
        status: true,
        totalAmount: true,
        interestAmount: true,
        fineAmount: true,
        heldAmount: true,
      },
    }),
    tx.closingReportDispute.count({ where: { status: 'ABERTA' } }),
    tx.operationalFeeEntry.groupBy({
      by: ['kind'],
      _sum: { amount: true },
    }),
  ]);

  const billedMap = new Map<string, number>();
  const receivedMap = new Map<string, number>();
  let currentHeldAmount = 0;
  let currentInterestAndFines = 0;

  for (const report of reports) {
    const total = toNumber(report.totalAmount);
    const interest = toNumber(report.interestAmount);
    const fine = toNumber(report.fineAmount);
    const principal = Math.max(0, total - interest - fine);
    billedMap.set(report.period, roundAmount((billedMap.get(report.period) ?? 0) + principal));
    if (report.status === 'QUITADO') {
      receivedMap.set(report.period, roundAmount((receivedMap.get(report.period) ?? 0) + principal));
    }
    if (report.period === activePeriod) {
      currentHeldAmount += toNumber(report.heldAmount);
      currentInterestAndFines += interest + fine;
    }
  }

  const cashVsAccrual: ExecutiveCashAccrualPoint[] = periods.map((period) => ({
    period,
    billedPrincipal: roundAmount(billedMap.get(period) ?? 0),
    cashReceived: roundAmount(receivedMap.get(period) ?? 0),
  }));

  let feeApurada = 0;
  let feeEstorno = 0;
  for (const entry of feeEntries) {
    if (entry.kind === 'APURADA') feeApurada = toNumber(entry._sum.amount ?? 0);
    if (entry.kind === 'ESTORNO') feeEstorno = toNumber(entry._sum.amount ?? 0);
  }

  return {
    cashVsAccrual,
    heldDisputeAmount: roundAmount(currentHeldAmount),
    interestAndFinesAmount: roundAmount(currentInterestAndFines),
    openDisputeCount: disputesCount,
    operationalFeeNet: roundAmount(Math.max(0, feeApurada - feeEstorno)),
  };
}

export async function queryDistributionSplitAndMarginsTx(tx: TenantTransaction, activePeriod: string) {
  const runs = await tx.distributionRun.findMany({
    where: { period: activePeriod },
    select: {
      productId: true,
      productCode: true,
      productName: true,
      baseAmount: true,
      licenseCount: true,
      lines: { select: { actor: true, amount: true } },
    },
    take: 50,
  });

  let grossLicenses = 0;
  let supplierAmount = 0;
  let managerAmount = 0;
  let supportAmount = 0;

  const serviceMargins: ExecutiveServiceMarginRow[] = runs.map((run) => {
    const base = toNumber(run.baseAmount);
    let runRepass = 0;
    let runSupport = 0;
    for (const line of run.lines) {
      const value = toNumber(line.amount);
      if (line.actor === 'FORNECEDOR') {
        supplierAmount += value;
        runRepass += value;
      } else if (line.actor === 'GESTOR') {
        managerAmount += value;
        runRepass += value;
      } else {
        supportAmount += value;
        runSupport += value;
      }
    }
    grossLicenses += base;
    return {
      productId: run.productId,
      productCode: run.productCode,
      productName: run.productName,
      grossAmount: roundAmount(base),
      repassAmount: roundAmount(runRepass),
      supportNetAmount: roundAmount(runSupport),
      licenseCount: run.licenseCount,
    };
  });

  const revenueSplit: ExecutiveRevenueSplit = {
    grossLicenses: roundAmount(grossLicenses),
    supplierAmount: roundAmount(supplierAmount),
    managerAmount: roundAmount(managerAmount),
    supportAmount: roundAmount(supportAmount),
  };

  return { revenueSplit, serviceMargins };
}
