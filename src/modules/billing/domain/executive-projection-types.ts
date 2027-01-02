export type ScenarioKey = 'conservador' | 'base' | 'otimista';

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
