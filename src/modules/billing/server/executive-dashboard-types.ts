import type { AgingBucketSummary } from '@/modules/billing/domain/comodato-aging-rules';
import type { CfoAlertEntry } from '@/modules/billing/domain/cfo-health-rules';
import type { SimulatorCatalogProduct } from '@/modules/billing/domain/executive-catalog-simulation-types';

export type ExecutiveRevenueSplit = {
  readonly grossLicenses: number;
  readonly supplierAmount: number;
  readonly managerAmount: number;
  readonly supportAmount: number;
};

export type ExecutiveCashAccrualPoint = {
  readonly period: string;
  readonly billedPrincipal: number;
  readonly cashReceived: number;
};

export type ExecutiveServiceMarginRow = {
  readonly productId: string;
  readonly productCode: string;
  readonly productName: string;
  readonly grossAmount: number;
  readonly repassAmount: number;
  readonly supportNetAmount: number;
  readonly licenseCount: number;
};

export type ExecutiveWithdrawalRow = {
  readonly id: string;
  readonly status: string;
  readonly remainingInstallments: number;
  readonly installmentAmount: number;
  readonly returnDeadlineAt: string;
  readonly penaltyAmount: number;
};

export type ExecutiveSimulatorDefaults = {
  readonly hardwareUnitCost: number;
  readonly comodatoMonthlyPrice: number;
  readonly serviceMonthlyPrice: number;
  readonly supplierSharePercent: number;
  readonly managerSharePercent: number;
};

export type ExecutiveDashboardData = {
  readonly period: string;
  readonly kpis: {
    readonly supportNetRevenue: number;
    readonly serviceMrr: number;
    readonly comodatoMonthlyRevenue: number;
    readonly overdueOver30Amount: number;
    readonly operationalFeeNet: number;
    readonly heldDisputeAmount: number;
    readonly openDisputeCount: number;
    readonly interestAndFinesAmount: number;
    readonly openPurchaseOrdersCount: number;
  };
  readonly inventoryCounts: {
    readonly active: number;
    readonly reserved: number;
    readonly replacedRma: number;
  };
  readonly revenueSplit: ExecutiveRevenueSplit;
  readonly cashVsAccrual: readonly ExecutiveCashAccrualPoint[];
  readonly agingBuckets: readonly AgingBucketSummary[];
  readonly serviceMargins: readonly ExecutiveServiceMarginRow[];
  readonly urgentWithdrawals: readonly ExecutiveWithdrawalRow[];
  readonly alerts: readonly CfoAlertEntry[];
  readonly simulatorDefaults: ExecutiveSimulatorDefaults;
  readonly simulatorCatalog: readonly SimulatorCatalogProduct[];
};
