'use client';

import type { ModalMarginControl } from '../hooks/useModalMarginControl';
import { Label } from '@/design-system/typography/label';

const MARGIN_PRESETS = [0, 15, 25, 35, 50] as const;

/** Campos editáveis de margem (%) com atalhos rápidos e seleção de base de incidência. */
export function MarginControlsSection({
  marginControl,
  disabled,
}: {
  readonly marginControl: ModalMarginControl;
  readonly disabled: boolean;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label htmlFor="modal-margin-percent" weight="bold">
          Margem do Integrador (%)
        </Label>
        <div className="flex items-center gap-2">
          <input
            id="modal-margin-percent" type="number" min={0} max={999.99} step={0.5} disabled={disabled}
            value={marginControl.marginPercent}
            onChange={(event) => {
              const parsed = Number(event.target.value);
              marginControl.onMarginPercentChange(Number.isFinite(parsed) ? Math.min(999.99, Math.max(0, parsed)) : 0);
            }}
            className="w-24 rounded border border-[var(--border-default)] bg-[var(--surface-inset)] px-2.5 py-1.5 text-right text-sm font-bold tabular-nums text-[var(--text-primary)]"
          />
          <span className="text-sm font-bold text-[var(--status-active-text)]">%</span>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Atalhos rápidos de margem">
        {MARGIN_PRESETS.map((preset) => {
          const active = Math.abs(marginControl.marginPercent - preset) < 0.001;
          return (
            <button
              key={preset} type="button" disabled={disabled}
              onClick={() => marginControl.onMarginPercentChange(preset)}
              className={`rounded-md border px-2 py-1 text-xs font-semibold tabular-nums transition-colors disabled:opacity-60 ${
                active
                  ? 'border-[var(--status-active-text)] bg-[var(--status-active-text)] text-[var(--surface-card)]'
                  : 'border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {preset}%
            </button>
          );
        })}
      </div>
      <input
        aria-label="Ajustar percentual de margem" type="range" min={0} max={200} step={1} disabled={disabled}
        value={Math.min(200, marginControl.marginPercent)}
        onChange={(event) => marginControl.onMarginPercentChange(Number(event.target.value))}
        className="w-full accent-[var(--status-active-text)]"
      />
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs">
        <span className="font-medium text-[var(--text-secondary)]">Base de incidência:</span>
        <div className="flex items-center gap-1.5" role="group" aria-label="Base de incidência da margem">
          {[
            { value: true, label: 'Equipamentos + Serviços' },
            { value: false, label: 'Apenas Serviços' },
          ].map((option) => {
            const active = marginControl.includeProducts === option.value;
            return (
              <button
                key={String(option.value)} type="button" disabled={disabled} aria-pressed={active}
                onClick={() => marginControl.onIncludeProductsChange(option.value)}
                className={`rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors disabled:opacity-60 ${
                  active
                    ? 'border-[var(--status-active-text)] bg-[var(--status-active-text)] text-[var(--surface-card)]'
                    : 'border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>
      <p className="text-xs text-[var(--text-secondary)]">A Licença básica CRM nunca recebe margem.</p>
    </div>
  );
}
