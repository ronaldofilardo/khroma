'use client';

import { useMemo, useState } from 'react';
import { simulateCatalogCashFlow } from '@/modules/billing/domain/executive-catalog-simulation-rules';
import {
  CATALOG_SIMULATION_PRESETS,
  type SimulatorCatalogProduct,
  type SimulatorTermMonths,
} from '@/modules/billing/domain/executive-catalog-simulation-types';
import type { ScenarioKey } from '@/modules/billing/domain/executive-projection-types';

function buildInitialVolumes(catalog: readonly SimulatorCatalogProduct[]): Record<string, number> {
  const volumes: Record<string, number> = {};
  for (const product of catalog) {
    volumes[product.id] = product.kind === 'equipamento' ? 2 : 5;
  }
  return volumes;
}

export function useCatalogSimulator(catalog: readonly SimulatorCatalogProduct[]) {
  const [scenario, setScenario] = useState<ScenarioKey>('base');
  const [termMonths, setTermMonths] = useState<SimulatorTermMonths>(24);
  const [volumesByProductId, setVolumesByProductId] = useState<Record<string, number>>(() =>
    buildInitialVolumes(catalog),
  );
  const [delinquencyPercent, setDelinquencyPercent] = useState(3);
  const [monthlyChurnPercent, setMonthlyChurnPercent] = useState(1.5);
  const [taxPercent, setTaxPercent] = useState(6);

  const applyScenario = (key: ScenarioKey) => {
    const preset = CATALOG_SIMULATION_PRESETS.find((entry) => entry.key === key);
    if (!preset) return;
    setScenario(key);
    setDelinquencyPercent(preset.delinquencyPercent);
    setMonthlyChurnPercent(preset.monthlyChurnPercent);
    const nextVolumes: Record<string, number> = {};
    for (const product of catalog) {
      const baseQty = product.kind === 'equipamento' ? 2 : 5;
      nextVolumes[product.id] = Math.max(0, Math.round(baseQty * preset.volumeMultiplier));
    }
    setVolumesByProductId(nextVolumes);
  };

  const setProductVolume = (productId: string, qty: number) => {
    setVolumesByProductId((current) => ({ ...current, [productId]: Math.max(0, Math.round(qty)) }));
  };

  const summary = useMemo(
    () =>
      simulateCatalogCashFlow({
        catalog,
        volumesByProductId,
        termMonths,
        horizonMonths: 36,
        delinquencyPercent,
        monthlyChurnPercent,
        taxPercent,
      }),
    [catalog, volumesByProductId, termMonths, delinquencyPercent, monthlyChurnPercent, taxPercent],
  );

  return {
    scenario,
    termMonths,
    setTermMonths,
    volumesByProductId,
    setProductVolume,
    delinquencyPercent,
    setDelinquencyPercent,
    monthlyChurnPercent,
    setMonthlyChurnPercent,
    taxPercent,
    setTaxPercent,
    applyScenario,
    summary,
  };
}
