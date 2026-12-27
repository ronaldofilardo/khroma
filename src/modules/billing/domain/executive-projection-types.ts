export type ScenarioKey = 'conservador' | 'base' | 'otimista';

export type ProjectionInput = {
  readonly horizonMonths: number;
  readonly monthlyUnits: number;
  readonly termMonths: 24 | 36 | 48;
  readonly hardwareUnitCost: number;
  readonly comodatoMonthlyPrice: number;
  readonly serviceMonthlyPrice: number;
  readonly supplierSharePercent: number;
  readonly managerSharePercent: number;
  readonly delinquencyPercent: number;
  readonly monthlyChurnPercent: number;
  readonly hardwareRecoveryPercent: number;
  readonly taxPercent: number;
  readonly gatewayFeePerUnit: number;
  readonly freightRmaPercent: number;
  readonly supplierPaymentDelayMonths: 0 | 1 | 2 | 3;
};

export type ProjectionPoint = {
  readonly month: number;
  readonly activeUnits: number;
  readonly grossComodatoRevenue: number;
  readonly grossServiceRevenue: number;
  readonly netCashIn: number;
  readonly totalCashOut: number;
  readonly monthlyCashFlow: number;
  readonly cumulativeCashFlow: number;
};

export type ProjectionSummary = {
  readonly points: readonly ProjectionPoint[];
  readonly finalActiveUnits: number;
  readonly finalMonthlyRevenue: number;
  readonly peakWorkingCapitalNeeded: number;
  readonly peakWorkingCapitalMonth: number;
  readonly breakEvenMonth: number | null;
  readonly unitPaybackMonths: number | null;
};
