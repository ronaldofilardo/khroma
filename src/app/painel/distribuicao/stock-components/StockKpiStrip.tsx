'use client';

import type { StockKpiBucket } from '@/modules/equipment/domain/stock-tracking-stage-types';
import type { StockTrackingScope } from '@/modules/equipment/server/stock-tracking-types';
import { buildStockBucketFilters } from './stock-kpi-cards';

type Props = {
  readonly activeBucket: StockKpiBucket;
  readonly scope?: StockTrackingScope;
  readonly onSelectBucket: (bucket: StockKpiBucket) => void;
};

export function StockKpiStrip({ activeBucket, scope = 'GLOBAL', onSelectBucket }: Props) {
  const filters = buildStockBucketFilters(scope);

  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Filtros rápidos de etapa do estoque">
      {filters.map((entry) => {
        const isSelected = activeBucket === entry.bucket;
        const pillClass = isSelected
          ? 'border-[var(--status-info-border)] bg-[var(--status-info-surface)] text-[var(--status-info-text)] font-bold'
          : 'border-[var(--color-border-subtle)] bg-[var(--color-surface)] text-[var(--text-secondary)] hover:bg-[var(--color-surface-subtle)] font-medium';
        return (
          <button
            key={entry.bucket}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onSelectBucket(isSelected && entry.bucket !== 'ALL' ? 'ALL' : entry.bucket)}
            className={`rounded-full border px-3 py-1.5 text-xs transition-colors ${pillClass}`}
          >
            {entry.label}
          </button>
        );
      })}
    </div>
  );
}
