import { describe, expect, it } from 'vitest';
import { DEFAULT_PROJECTION_BASE } from './executive-projection-presets';
import { simulateExecutiveProjection } from './executive-projection-rules';

describe('simulateExecutiveProjection', () => {
  it('computes positive peak working capital when hardware is bought upfront', () => {
    const result = simulateExecutiveProjection({
      ...DEFAULT_PROJECTION_BASE,
      horizonMonths: 24,
      supplierPaymentDelayMonths: 0,
    });

    expect(result.points).toHaveLength(24);
    expect(result.peakWorkingCapitalNeeded).toBeGreaterThan(0);
    expect(result.peakWorkingCapitalMonth).toBeGreaterThanOrEqual(1);
    expect(result.unitPaybackMonths).toBeGreaterThan(0);
  });

  it('returns null unit payback when monthly margin cannot cover costs', () => {
    const result = simulateExecutiveProjection({
      ...DEFAULT_PROJECTION_BASE,
      comodatoMonthlyPrice: 0,
      serviceMonthlyPrice: 10,
      supplierSharePercent: 60,
      managerSharePercent: 40,
      taxPercent: 20,
    });

    expect(result.unitPaybackMonths).toBeNull();
  });

  it('reduces final active units when monthly churn increases', () => {
    const lowChurn = simulateExecutiveProjection({ ...DEFAULT_PROJECTION_BASE, monthlyChurnPercent: 0 });
    const highChurn = simulateExecutiveProjection({ ...DEFAULT_PROJECTION_BASE, monthlyChurnPercent: 5 });

    expect(highChurn.finalActiveUnits).toBeLessThan(lowChurn.finalActiveUnits);
  });

  it('clamps horizon between 12 and 48 months', () => {
    const shortRun = simulateExecutiveProjection({ ...DEFAULT_PROJECTION_BASE, horizonMonths: 3 });
    const longRun = simulateExecutiveProjection({ ...DEFAULT_PROJECTION_BASE, horizonMonths: 99 });

    expect(shortRun.points).toHaveLength(12);
    expect(longRun.points).toHaveLength(48);
  });
});
