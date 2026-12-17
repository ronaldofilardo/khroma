'use client';

import { normalizeSerialNumber } from '@/modules/equipment/domain/batch-serial-dedup-rules';

type GridProps = {
  readonly entryIndex: number;
  readonly serialNumbers: readonly string[];
  readonly duplicateSet: ReadonlySet<string>;
  readonly onUpdateSerial: (serialIndex: number, serialValue: string) => void;
};

export function BatchSerialInputsGrid({
  entryIndex,
  serialNumbers,
  duplicateSet,
  onUpdateSerial,
}: GridProps) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
          Números de Série ({serialNumbers.length} unidades previstas):
        </span>
        <span className="text-[10px] text-[var(--text-muted)]">Campos em branco ficam pendentes · salvos em MAIÚSCULAS</span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-40 overflow-y-auto p-1.5 border border-[var(--border-subtle)] rounded bg-[var(--surface-card)]">
        {serialNumbers.map((serial, serialIndex) => {
          const normalized = normalizeSerialNumber(serial);
          const isBlank = normalized.length === 0;
          const isDuplicate = !isBlank && duplicateSet.has(normalized);
          const inputClass = isDuplicate
            ? 'border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] text-[var(--status-danger-text)] font-bold focus:border-[var(--status-danger-border)]'
            : isBlank
              ? 'border-[var(--border-default)] bg-[var(--surface-inset)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--status-info-border)]'
              : 'border-[var(--status-active-border)] bg-[var(--status-active-surface)] text-[var(--status-active-text)] font-bold focus:border-[var(--status-active-border)]';

          return (
            <div key={`serial-${entryIndex}-${serialIndex}`} className="flex flex-col gap-0.5">
              <input
                type="text"
                value={serial}
                placeholder={`S/N #${serialIndex + 1}`}
                aria-label={`Produto ${entryIndex + 1}, Número de Série ${serialIndex + 1}`}
                aria-invalid={isDuplicate}
                onChange={(event) => onUpdateSerial(serialIndex, event.target.value)}
                className={`w-full rounded border px-2 py-1 text-xs font-mono font-medium uppercase transition-colors focus:outline-none ${inputClass}`}
              />
              {isDuplicate && <span className="text-[10px] font-semibold text-[var(--status-danger-text)]">S/N duplicado</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
