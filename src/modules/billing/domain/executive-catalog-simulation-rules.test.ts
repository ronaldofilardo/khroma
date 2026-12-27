import { describe, expect, it } from 'vitest';
import { simulateCatalogCashFlow } from './executive-catalog-simulation-rules';
import type { SimulatorCatalogProduct } from './executive-catalog-simulation-types';

const SAMPLE_CATALOG: readonly SimulatorCatalogProduct[] = [
  {
    id: 'cam-1',
    code: 'CAM-01',
    name: 'Câmera Bullet',
    kind: 'equipamento',
    pricingByTerm: {
      24: { monthlyCharge: 100, monthlyPayable: 20, hardwareTotalCost: 1200 },
      36: { monthlyCharge: 80, monthlyPayable: 15, hardwareTotalCost: 1200 },
      48: { monthlyCharge: 65, monthlyPayable: 12, hardwareTotalCost: 1200 },
    },
  },
  {
    id: 'srv-1',
    code: 'SRV-01',
    name: 'Monitoramento',
    kind: 'servico',
    pricingByTerm: {
      24: { monthlyCharge: 50, monthlyPayable: 15, hardwareTotalCost: 0 },
      36: { monthlyCharge: 50, monthlyPayable: 15, hardwareTotalCost: 0 },
      48: { monthlyCharge: 50, monthlyPayable: 15, hardwareTotalCost: 0 },
    },
  },
];

describe('simulateCatalogCashFlow', () => {
  it('produces working capital valley and break-even for hardware plus service mix', () => {
    const result = simulateCatalogCashFlow({
      catalog: SAMPLE_CATALOG,
      volumesByProductId: { 'cam-1': 5, 'srv-1': 5 },
      termMonths: 24,
      horizonMonths: 36,
      delinquencyPercent: 3,
      monthlyChurnPercent: 1,
      taxPercent: 6,
    });

    expect(result.points).toHaveLength(36);
    expect(result.peakWorkingCapitalNeeded).toBeGreaterThan(0);
    expect(result.unitPaybackMonths).toBeGreaterThan(0);
  });

  it('returns zero revenue and zero capex when all volumes are zero', () => {
    const result = simulateCatalogCashFlow({
      catalog: SAMPLE_CATALOG,
      volumesByProductId: { 'cam-1': 0, 'srv-1': 0 },
      termMonths: 24,
      horizonMonths: 12,
      delinquencyPercent: 3,
      monthlyChurnPercent: 1,
      taxPercent: 6,
    });

    expect(result.finalMonthlyRevenue).toBe(0);
    expect(result.peakWorkingCapitalNeeded).toBe(0);
    expect(result.unitPaybackMonths).toBeNull();
  });
});
