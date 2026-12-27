import { roundAmount } from './decimal-rules';
import { computeMonthlyPoint, computeUnitPayback } from './executive-projection-math';
import type { ProjectionInput, ProjectionPoint, ProjectionSummary } from './executive-projection-types';

export function simulateExecutiveProjection(input: ProjectionInput): ProjectionSummary {
  const horizon = Math.max(12, Math.min(48, Math.round(input.horizonMonths)));
  const points: ProjectionPoint[] = [];
  let activeUnits = 0;
  let cumulative = 0;
  let lowestCumulative = 0;
  let peakMonth = 0;
  let breakEvenMonth: number | null = null;

  for (let month = 1; month <= horizon; month += 1) {
    activeUnits = Math.max(0, activeUnits * (1 - input.monthlyChurnPercent / 100) + input.monthlyUnits);
    const point = computeMonthlyPoint(month, activeUnits, input, cumulative);
    cumulative = point.cumulativeCashFlow;
    if (cumulative < lowestCumulative) {
      lowestCumulative = cumulative;
      peakMonth = month;
    }
    if (peakMonth > 0 && breakEvenMonth === null && cumulative >= 0) breakEvenMonth = month;
    points.push(point);
  }

  const lastPoint = points[points.length - 1];
  return {
    points,
    finalActiveUnits: lastPoint ? lastPoint.activeUnits : 0,
    finalMonthlyRevenue: lastPoint ? roundAmount(lastPoint.grossComodatoRevenue + lastPoint.grossServiceRevenue) : 0,
    peakWorkingCapitalNeeded: roundAmount(Math.abs(lowestCumulative)),
    peakWorkingCapitalMonth: peakMonth,
    breakEvenMonth,
    unitPaybackMonths: computeUnitPayback(input),
  };
}
