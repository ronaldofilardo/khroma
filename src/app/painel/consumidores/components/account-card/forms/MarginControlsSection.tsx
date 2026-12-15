'use client';

import type { ModalMarginControl } from '../hooks/useModalMarginControl';

/** Campos editáveis de margem exibidos apenas na 1ª inserção. */
export function MarginControlsSection({
  marginControl,
  disabled,
}: {
  readonly marginControl: ModalMarginControl;
  readonly disabled: boolean;
}) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor="modal-margin-percent" className="text-sm font-bold text-[var(--text-primary)]">
          Margem do Integrador (%)
        </label>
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
      <input
        aria-label="Ajustar percentual de margem" type="range" min={0} max={200} step={1} disabled={disabled}
        value={Math.min(200, marginControl.marginPercent)}
        onChange={(event) => marginControl.onMarginPercentChange(Number(event.target.value))}
        className="mt-2.5 w-full accent-[var(--status-active-text)]"
      />
      <p className="mt-2 text-xs text-[var(--text-secondary)]">
        Aplicada sobre equipamentos + serviços (exceto Licença básica CRM).
      </p>
    </>
  );
}
