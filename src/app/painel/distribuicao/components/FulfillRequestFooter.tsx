'use client';

import { getFulfillSubmitLabel } from './FulfillStockSelection';

export function FulfillRequestFooter({
  isPending,
  selectedCount,
  remaining,
  onClose,
}: {
  readonly isPending: boolean;
  readonly selectedCount: number;
  readonly remaining: number;
  readonly onClose: () => void;
}) {
  return (
    <div className="flex justify-end gap-2 pt-2 border-t border-[var(--color-border-subtle)]">
      <button
        type="button"
        onClick={onClose}
        disabled={isPending}
        className="rounded border border-[var(--color-border-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-subtle)]"
      >
        Cancelar
      </button>
      <button
        type="submit"
        disabled={isPending || selectedCount === 0}
        className="rounded bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
      >
        {getFulfillSubmitLabel(isPending, selectedCount, remaining)}
      </button>
    </div>
  );
}
