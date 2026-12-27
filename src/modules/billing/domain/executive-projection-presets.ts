import type { ProjectionInput, ScenarioKey } from './executive-projection-types';

export type ScenarioPreset = {
  readonly key: ScenarioKey;
  readonly label: string;
  readonly description: string;
  readonly overrides: Pick<
    ProjectionInput,
    'monthlyUnits' | 'delinquencyPercent' | 'monthlyChurnPercent' | 'hardwareRecoveryPercent'
  >;
};

export const EXECUTIVE_SCENARIO_PRESETS: readonly ScenarioPreset[] = [
  {
    key: 'conservador',
    label: 'Conservador',
    description: 'Crescimento cauteloso com maior atraso e saídas.',
    overrides: { monthlyUnits: 10, delinquencyPercent: 6, monthlyChurnPercent: 2.5, hardwareRecoveryPercent: 60 },
  },
  {
    key: 'base',
    label: 'Base',
    description: 'Ritmo equilibrado para planejamento trimestral.',
    overrides: { monthlyUnits: 20, delinquencyPercent: 3, monthlyChurnPercent: 1.5, hardwareRecoveryPercent: 75 },
  },
  {
    key: 'otimista',
    label: 'Otimista',
    description: 'Expansão acelerada com baixa inadimplência.',
    overrides: { monthlyUnits: 35, delinquencyPercent: 1.5, monthlyChurnPercent: 0.8, hardwareRecoveryPercent: 85 },
  },
];

export const DEFAULT_PROJECTION_BASE: ProjectionInput = {
  horizonMonths: 36,
  monthlyUnits: 20,
  termMonths: 24,
  hardwareUnitCost: 1200,
  comodatoMonthlyPrice: 80,
  serviceMonthlyPrice: 60,
  supplierSharePercent: 25,
  managerSharePercent: 15,
  delinquencyPercent: 3,
  monthlyChurnPercent: 1.5,
  hardwareRecoveryPercent: 75,
  taxPercent: 6,
  gatewayFeePerUnit: 2,
  freightRmaPercent: 4,
  supplierPaymentDelayMonths: 1,
};
