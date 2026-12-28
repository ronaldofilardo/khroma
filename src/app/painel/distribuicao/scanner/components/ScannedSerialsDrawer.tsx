'use client';

import { useState } from 'react';
import type { ScannedSerialEntry } from '../types';

type ScannedSerialsDrawerProps = {
  readonly serials: readonly ScannedSerialEntry[];
  readonly onRemoveSerial: (serialNumber: string) => void;
  readonly isPending: boolean;
};

export function ScannedSerialsDrawer({
  serials,
  onRemoveSerial,
  isPending,
}: ScannedSerialsDrawerProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] overflow-hidden flex flex-col">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full p-3.5 flex items-center justify-between text-left hover:bg-[var(--color-surface-subtle)] transition-colors"
      >
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-[var(--color-text-primary)]">
            Seriais Bipados ({serials.length})
          </span>
          <span className="text-[10px] rounded bg-[var(--color-surface-subtle)] px-2 py-0.5 text-[var(--color-text-secondary)] font-semibold">
            {isOpen ? 'Ocultar' : 'Ver lista'}
          </span>
        </div>
        <span className="text-xs text-[var(--color-text-muted)] font-mono">
          <svg className={`h-3 w-3 transition-transform ${isOpen ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
        </span>
      </button>

      {isOpen && (
        <div className="border-t border-[var(--color-border-subtle)] p-3 max-h-56 overflow-y-auto flex flex-col gap-1.5 bg-[var(--color-surface-subtle)]">
          {serials.length === 0 ? (
            <p className="text-xs text-center text-[var(--color-text-muted)] py-3">
              Nenhum serial bipado ainda neste lote.
            </p>
          ) : (
            serials.map((entry, index) => (
              <div
                key={entry.id || `sn-${index}`}
                className="flex items-center justify-between rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3 py-2 text-xs"
              >
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[var(--color-text-muted)] text-[10px] w-6">
                    #{serials.length - index}
                  </span>
                  <span className="font-mono font-semibold text-[var(--color-text-primary)]">
                    {entry.serialNumber}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => onRemoveSerial(entry.serialNumber)}
                  className="text-[11px] text-[var(--status-danger-text)] hover:text-[var(--status-danger-text)] font-semibold disabled:opacity-50 transition-colors px-1.5 py-0.5 rounded hover:bg-[var(--status-danger-surface)]"
                >
                  Estornar
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
