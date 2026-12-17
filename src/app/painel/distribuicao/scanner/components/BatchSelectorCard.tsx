'use client';

import type { OpenBatchCardData } from '../types';

type BatchSelectorCardProps = {
  readonly batches: readonly OpenBatchCardData[];
  readonly selectedBatchId: string | null;
  readonly onSelectBatch: (batchId: string) => void;
};

export function BatchSelectorCard({
  batches,
  selectedBatchId,
  onSelectBatch,
}: BatchSelectorCardProps) {
  if (batches.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6 text-center text-xs text-[var(--color-text-muted)]">
        Nenhum lote aberto aguardando conferência no momento.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2.5">
      <span className="text-xs font-bold text-[var(--color-text-secondary)] uppercase tracking-wide">
        Selecione o Lote Aberto para Conferência:
      </span>
      <div className="grid grid-cols-1 gap-2.5">
        {batches.map((batch) => {
          const isSelected = batch.id === selectedBatchId;
          const currentCount = batch.inventories.length;
          const percent = Math.min(100, Math.round((currentCount / batch.expectedQuantity) * 100));

          return (
            <button
              key={batch.id}
              type="button"
              onClick={() => onSelectBatch(batch.id)}
              className={`rounded-lg border p-3.5 text-left transition-all ${
                isSelected
                  ? 'border-[var(--status-info-border)] bg-[var(--status-info-surface)] shadow-sm'
                  : 'border-[var(--color-border-subtle)] bg-[var(--color-surface)] hover:border-[var(--color-border-strong)]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="font-bold text-sm text-[var(--color-text-primary)]">
                  📦 {batch.code}
                </span>
                <span className="rounded bg-[var(--status-info-surface)] px-2 py-0.5 text-[10px] font-bold text-[var(--status-info-text)]">
                  {currentCount} / {batch.expectedQuantity} un ({percent}%)
                </span>
              </div>
              <p className="text-xs text-[var(--color-text-secondary)] font-medium">
                {batch.productCode} — {batch.productName}
              </p>
              <p className="text-[11px] text-[var(--color-text-muted)] mt-0.5">
                Fornecedor: {batch.supplierName} • Status: {batch.status}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
