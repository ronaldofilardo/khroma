'use client';

import type { StockKpiBucket } from '@/modules/equipment/domain/stock-tracking-stage-types';
import type { StockTrackingKpisDto, StockTrackingScope } from '@/modules/equipment/server/stock-tracking-types';
import { buildStockKpiCards, type KpiCardSpec } from './stock-kpi-cards';

type Props = {
  readonly kpis: StockTrackingKpisDto;
  readonly activeBucket: StockKpiBucket;
  readonly scope?: StockTrackingScope;
  readonly onSelectBucket: (bucket: StockKpiBucket) => void;
};

function getValueClass(card: KpiCardSpec): string {
  if (card.value <= 0) return 'text-[var(--color-text-primary)]';
  if (card.accent === 'danger') return 'text-[var(--status-danger-text)]';
  if (card.accent === 'pending') return 'text-[var(--status-pending-text)]';
  if (card.accent === 'active') return 'text-[var(--status-active-text)]';
  return 'text-[var(--color-text-primary)]';
}

export function StockKpiStrip({ kpis, activeBucket, scope = 'GLOBAL', onSelectBucket }: Props) {
  const cards = buildStockKpiCards(kpis, scope);
  const gridCols = scope === 'GLOBAL' ? 'lg:grid-cols-9' : 'lg:grid-cols-8';

  return (
    <div className={`grid grid-cols-2 sm:grid-cols-4 ${gridCols} gap-2`} role="group" aria-label="Indicadores de estoque">
      {cards.map((card) => {
        const isSelected = activeBucket === card.bucket;
        const borderClass = isSelected
          ? 'border-[var(--status-info-border)] bg-[var(--status-info-surface)]'
          : 'border-[var(--color-border-subtle)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-subtle)]';
        return (
          <button
            key={card.bucket}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onSelectBucket(isSelected && card.bucket !== 'ALL' ? 'ALL' : card.bucket)}
            className={`flex flex-col items-start rounded-lg border px-3 py-2 text-left transition-colors ${borderClass}`}
          >
            <span className="text-[10px] font-semibold uppercase tracking-wide text-[var(--color-text-secondary)]">
              {card.label}
            </span>
            <span className={`mt-0.5 text-lg font-bold tabular-nums ${getValueClass(card)}`}>
              {card.value}
            </span>
          </button>
        );
      })}
    </div>
  );
}
