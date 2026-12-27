'use client';

import { useMemo, useState } from 'react';
import {
  DEFAULT_PROJECTION_BASE,
  EXECUTIVE_SCENARIO_PRESETS,
} from '@/modules/billing/domain/executive-projection-presets';
import { simulateExecutiveProjection } from '@/modules/billing/domain/executive-projection-rules';
import type { ProjectionInput, ScenarioKey } from '@/modules/billing/domain/executive-projection-types';
import type { ExecutiveSimulatorDefaults } from '@/modules/billing/server/executive-dashboard-types';

export function useFinancialSimulator(defaults: ExecutiveSimulatorDefaults) {
  const [scenario, setScenario] = useState<ScenarioKey>('base');
  const [input, setInput] = useState<ProjectionInput>({
    ...DEFAULT_PROJECTION_BASE,
    hardwareUnitCost: defaults.hardwareUnitCost,
    comodatoMonthlyPrice: defaults.comodatoMonthlyPrice,
    serviceMonthlyPrice: defaults.serviceMonthlyPrice,
    supplierSharePercent: defaults.supplierSharePercent,
    managerSharePercent: defaults.managerSharePercent,
  });

  const applyScenario = (key: ScenarioKey) => {
    const preset = EXECUTIVE_SCENARIO_PRESETS.find((entry) => entry.key === key);
    if (!preset) return;
    setScenario(key);
    setInput((current) => ({ ...current, ...preset.overrides }));
  };

  const updateField = <Field extends keyof ProjectionInput>(
    field: Field,
    value: ProjectionInput[Field],
  ) => {
    setInput((current) => ({ ...current, [field]: value }));
  };

  const summary = useMemo(() => simulateExecutiveProjection(input), [input]);

  return { scenario, input, summary, applyScenario, updateField };
}
