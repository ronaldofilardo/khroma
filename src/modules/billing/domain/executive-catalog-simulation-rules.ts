import { roundAmount } from './decimal-rules';
import type { ProjectionPoint, ProjectionSummary } from './executive-projection-types';
import type { CatalogSimulationInput } from './executive-catalog-simulation-types';

function computeTotalsPerBatch(input: CatalogSimulationInput) {
  let monthlyChargePerBatch = 0;
  let monthlyPayablePerBatch = 0;
  let hardwareCapexPerBatch = 0;
  let unitsPerBatch = 0;

  for (const product of input.catalog) {
    const qty = Math.max(0, Number(input.volumesByProductId[product.id] ?? 0));
    if (qty <= 0) continue;
    const pricing = product.pricingByTerm[input.termMonths];
    monthlyChargePerBatch += qty * pricing.monthlyCharge;
    monthlyPayablePerBatch += qty * pricing.monthlyPayable;
    if (product.kind === 'equipamento') {
      hardwareCapexPerBatch += qty * pricing.hardwareTotalCost;
    }
    unitsPerBatch += qty;
  }

  return { monthlyChargePerBatch, monthlyPayablePerBatch, hardwareCapexPerBatch, unitsPerBatch };
}

export function simulateCatalogCashFlow(input: CatalogSimulationInput): ProjectionSummary {
  const horizon = Math.max(12, Math.min(48, Math.round(input.horizonMonths)));
  const batch = computeTotalsPerBatch(input);
  const netMarginPerBatch =
    batch.monthlyChargePerBatch * (1 - input.delinquencyPercent / 100 - input.taxPercent / 100) -
    batch.monthlyPayablePerBatch;
  const points: ProjectionPoint[] = [];
  let activeBatches = 0;
  let cumulative = 0;
  let lowest = 0;
  let peakMonth = 0;
  let breakEvenMonth: number | null = null;
  for (let month = 1; month <= horizon; month += 1) {
    activeBatches = Math.max(0, activeBatches * (1 - input.monthlyChurnPercent / 100) + 1);
    const grossCharge = roundAmount(activeBatches * batch.monthlyChargePerBatch);
    const netCashIn = roundAmount(grossCharge * (1 - input.delinquencyPercent / 100));
    const totalCashOut = roundAmount(
      batch.hardwareCapexPerBatch + activeBatches * (batch.monthlyPayablePerBatch + grossCharge * (input.taxPercent / 100)),
    );
    const monthlyCashFlow = roundAmount(netCashIn - totalCashOut);
    cumulative = roundAmount(cumulative + monthlyCashFlow);
    if (cumulative < lowest) { lowest = cumulative; peakMonth = month; }
    if (peakMonth > 0 && breakEvenMonth === null && cumulative >= 0) breakEvenMonth = month;
    points.push({ month, activeUnits: Math.round(activeBatches * batch.unitsPerBatch), grossComodatoRevenue: grossCharge, grossServiceRevenue: 0, netCashIn, totalCashOut, monthlyCashFlow, cumulativeCashFlow: cumulative });
  }
  const lastPoint = points[points.length - 1];
  const payback = netMarginPerBatch > 0 && batch.hardwareCapexPerBatch > 0 ? Math.ceil(batch.hardwareCapexPerBatch / netMarginPerBatch) : null;
  return { points, finalActiveUnits: lastPoint?.activeUnits ?? 0, finalMonthlyRevenue: lastPoint?.grossComodatoRevenue ?? 0, peakWorkingCapitalNeeded: roundAmount(Math.abs(lowest)), peakWorkingCapitalMonth: peakMonth, breakEvenMonth, unitPaybackMonths: payback };
}
