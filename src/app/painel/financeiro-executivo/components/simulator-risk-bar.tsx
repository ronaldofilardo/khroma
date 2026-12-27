'use client';

import {
  CATALOG_SIMULATION_PRESETS,
  type SimulatorTermMonths,
} from '@/modules/billing/domain/executive-catalog-simulation-types';
import type { ScenarioKey } from '@/modules/billing/domain/executive-projection-types';

const TERMS: readonly SimulatorTermMonths[] = [24, 36, 48];

export function SimulatorRiskBar({
  scenario,
  termMonths,
  delinquencyPercent,
  monthlyChurnPercent,
  taxPercent,
  onSelectScenario,
  onSelectTerm,
  onDelinquencyChange,
  onChurnChange,
  onTaxChange,
}: {
  readonly scenario: ScenarioKey;
  readonly termMonths: SimulatorTermMonths;
  readonly delinquencyPercent: number;
  readonly monthlyChurnPercent: number;
  readonly taxPercent: number;
  readonly onSelectScenario: (key: ScenarioKey) => void;
  readonly onSelectTerm: (term: SimulatorTermMonths) => void;
  readonly onDelinquencyChange: (value: number) => void;
  readonly onChurnChange: (value: number) => void;
  readonly onTaxChange: (value: number) => void;
}) {
  return (
    <section className="flex flex-wrap items-end justify-between gap-4 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4">
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-medium text-[var(--text-secondary)]">Cenário</span>
        <div className="flex gap-2" role="group" aria-label="Cenários rápidos">
          {CATALOG_SIMULATION_PRESETS.map((preset) => (
            <button
              key={preset.key}
              type="button"
              onClick={() => onSelectScenario(preset.key)}
              aria-pressed={scenario === preset.key}
              className={
                scenario === preset.key
                  ? 'rounded-[var(--radius-sm)] bg-[var(--accent-brand)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-brand-contrast)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-brand)]'
                  : 'rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-card)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-brand)]'
              }
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-medium text-[var(--text-secondary)]">Prazo do contrato</span>
        <div className="flex gap-2" role="group" aria-label="Prazo do comodato">
          {TERMS.map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => onSelectTerm(term)}
              aria-pressed={termMonths === term}
              className={
                termMonths === term
                  ? 'rounded-[var(--radius-sm)] bg-[var(--accent-trust)] px-2.5 py-1.5 font-mono text-xs font-semibold text-[var(--text-inverse)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-trust)]'
                  : 'rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-card)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-trust)]'
              }
            >
              {term}m
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <label className="flex flex-col gap-1 text-xs text-[var(--text-secondary)]">
          Inadimplência (%)
          <input type="number" min={0} max={100} step={0.5} value={delinquencyPercent} onChange={(event) => onDelinquencyChange(Math.max(0, Math.min(100, Number(event.target.value) || 0)))} className="w-24 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-inset)] px-2 py-1 font-mono text-xs tabular-nums text-[var(--text-primary)]" />
        </label>
        <label className="flex flex-col gap-1 text-xs text-[var(--text-secondary)]">
          Churn / mês (%)
          <input type="number" min={0} max={50} step={0.5} value={monthlyChurnPercent} onChange={(event) => onChurnChange(Math.max(0, Math.min(50, Number(event.target.value) || 0)))} className="w-24 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-inset)] px-2 py-1 font-mono text-xs tabular-nums text-[var(--text-primary)]" />
        </label>
        <label className="flex flex-col gap-1 text-xs text-[var(--text-secondary)]">
          Impostos (%)
          <input type="number" min={0} max={50} step={0.5} value={taxPercent} onChange={(event) => onTaxChange(Math.max(0, Math.min(50, Number(event.target.value) || 0)))} className="w-24 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-inset)] px-2 py-1 font-mono text-xs tabular-nums text-[var(--text-primary)]" />
        </label>
      </div>
    </section>
  );
}
