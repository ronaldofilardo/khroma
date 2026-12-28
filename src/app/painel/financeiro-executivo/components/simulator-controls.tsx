'use client';

import { EXECUTIVE_SCENARIO_PRESETS } from '@/modules/billing/domain/executive-projection-presets';
import type { ProjectionInput, ScenarioKey } from '@/modules/billing/domain/executive-projection-types';
import { Label } from '@/design-system/typography/label';

type NumberFieldProps = {
  readonly id: string;
  readonly label: string;
  readonly value: number;
  readonly min: number;
  readonly step?: number;
  readonly onChange: (nextValue: number) => void;
};

function NumberField({ id, label, value, min, step = 1, onChange }: NumberFieldProps) {
  return (
    <Label htmlFor={id} size="xs" className="flex flex-col gap-1 text-[var(--text-secondary)]">
      {label}
      <input
        id={id}
        type="number"
        min={min}
        step={step}
        value={value}
        onChange={(event) => onChange(Math.max(min, Number(event.target.value) || 0))}
        className="rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-inset)] px-2.5 py-1.5 font-mono text-sm tabular-nums text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-brand)]"
      />
    </Label>
  );
}

export function SimulatorControls({
  scenario,
  input,
  onSelectScenario,
  onUpdateField,
}: {
  readonly scenario: ScenarioKey;
  readonly input: ProjectionInput;
  readonly onSelectScenario: (key: ScenarioKey) => void;
  readonly onUpdateField: <Field extends keyof ProjectionInput>(field: Field, value: ProjectionInput[Field]) => void;
}) {
  return (
    <section className="flex flex-col gap-4 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Cenários rápidos">
        {EXECUTIVE_SCENARIO_PRESETS.map((preset) => {
          const active = scenario === preset.key;
          return (
            <button
              key={preset.key}
              type="button"
              onClick={() => onSelectScenario(preset.key)}
              aria-pressed={active}
              className={
                active
                  ? 'rounded-[var(--radius-sm)] bg-[var(--accent-brand)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-brand-contrast)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-brand)]'
                  : 'rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-card)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-brand)]'
              }
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <NumberField id="sim-units" label="Novos equipamentos / mês" value={input.monthlyUnits} min={1} onChange={(val) => onUpdateField('monthlyUnits', val)} />
        <NumberField id="sim-cost" label="Valor comodato / eqp. (R$)" value={input.hardwareUnitCost} min={0} step={50} onChange={(val) => onUpdateField('hardwareUnitCost', val)} />
        <NumberField id="sim-comodato" label="Mensalidade comodato (R$)" value={input.comodatoMonthlyPrice} min={0} step={5} onChange={(val) => onUpdateField('comodatoMonthlyPrice', val)} />
        <NumberField id="sim-service" label="Mensalidade serviço (R$)" value={input.serviceMonthlyPrice} min={0} step={5} onChange={(val) => onUpdateField('serviceMonthlyPrice', val)} />
        <NumberField id="sim-delinq" label="Inadimplência esperada (%)" value={input.delinquencyPercent} min={0} step={0.5} onChange={(val) => onUpdateField('delinquencyPercent', Math.min(100, val))} />
        <NumberField id="sim-churn" label="Churn / retiradas mês (%)" value={input.monthlyChurnPercent} min={0} step={0.5} onChange={(val) => onUpdateField('monthlyChurnPercent', Math.min(50, val))} />
        <NumberField id="sim-recovery" label="Recuperação de hardware (%)" value={input.hardwareRecoveryPercent} min={0} step={5} onChange={(val) => onUpdateField('hardwareRecoveryPercent', Math.min(100, val))} />
        <NumberField id="sim-tax" label="Impostos efetivos (%)" value={input.taxPercent} min={0} step={0.5} onChange={(val) => onUpdateField('taxPercent', Math.min(50, val))} />
        <NumberField id="sim-rma" label="Frete / RMA mensal (%)" value={input.freightRmaPercent} min={0} step={0.5} onChange={(val) => onUpdateField('freightRmaPercent', Math.min(50, val))} />
      </div>
    </section>
  );
}
