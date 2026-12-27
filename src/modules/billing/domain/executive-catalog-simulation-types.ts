import type { ScenarioKey } from './executive-projection-types';

export type SimulatorTermMonths = 24 | 36 | 48;

export type SimulatorProductKind = 'equipamento' | 'servico';

export type SimulatorTermPricing = {
  readonly monthlyCharge: number;
  readonly monthlyPayable: number;
  readonly hardwareTotalCost: number;
};

export type SimulatorCatalogProduct = {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly kind: SimulatorProductKind;
  readonly pricingByTerm: Record<SimulatorTermMonths, SimulatorTermPricing>;
};

export type CatalogSimulationInput = {
  readonly catalog: readonly SimulatorCatalogProduct[];
  readonly volumesByProductId: Readonly<Record<string, number>>;
  readonly termMonths: SimulatorTermMonths;
  readonly horizonMonths: number;
  readonly delinquencyPercent: number;
  readonly monthlyChurnPercent: number;
  readonly taxPercent: number;
};

export type CatalogSimulationPreset = {
  readonly key: ScenarioKey;
  readonly label: string;
  readonly volumeMultiplier: number;
  readonly delinquencyPercent: number;
  readonly monthlyChurnPercent: number;
};

export const CATALOG_SIMULATION_PRESETS: readonly CatalogSimulationPreset[] = [
  { key: 'conservador', label: 'Conservador', volumeMultiplier: 0.5, delinquencyPercent: 6, monthlyChurnPercent: 2.5 },
  { key: 'base', label: 'Base', volumeMultiplier: 1, delinquencyPercent: 3, monthlyChurnPercent: 1.5 },
  { key: 'otimista', label: 'Otimista', volumeMultiplier: 1.75, delinquencyPercent: 1.5, monthlyChurnPercent: 0.8 },
];
