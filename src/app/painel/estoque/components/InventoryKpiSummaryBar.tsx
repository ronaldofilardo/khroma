'use client';

import type { InventoryKpiBucket, InventorySummaryCounts } from '@/modules/equipment/domain/inventory-summary-rules';

type KpiCardDef = {
  readonly key: InventoryKpiBucket;
  readonly label: string;
  readonly value: number;
  readonly tone: string;
};

export function InventoryKpiSummaryBar({
  summary,
  activeBucket,
  onSelectBucket,
}: {
  readonly summary: InventorySummaryCounts;
  readonly activeBucket: InventoryKpiBucket;
  readonly onSelectBucket: (bucket: InventoryKpiBucket) => void;
}) {
  const cards: readonly KpiCardDef[] = [
    { key: 'ALL', label: 'Total Global', value: summary.total, tone: 'text-[var(--color-text-primary)]' },
    { key: 'CENTRAL', label: 'Estoque Central', value: summary.central, tone: 'text-[var(--status-active-text)]' },
    { key: 'IN_TRANSIT', label: 'Em Trânsito', value: summary.inTransit, tone: 'text-[var(--status-pending-text)]' },
    { key: 'DISTRIBUTOR', label: 'Distribuidores', value: summary.distributor, tone: 'text-[var(--status-info-text)]' },
    { key: 'INTEGRATOR', label: 'Integradores', value: summary.integrator, tone: 'text-[var(--text-secondary)]' },
    { key: 'FIELD', label: 'Em Campo', value: summary.field, tone: 'text-[var(--status-info-text)]' },
    { key: 'COMODATO_ALERT', label: 'Comodato Alerta', value: summary.comodatoAlert, tone: 'text-[var(--status-danger-text)]' },
  ];

  return (
    <div className="mb-4 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
      {cards.map((card) => {
        const isActive = activeBucket === card.key;
        return (
          <button
            key={card.key}
            type="button"
            aria-pressed={isActive}
            onClick={() => onSelectBucket(isActive && card.key !== 'ALL' ? 'ALL' : card.key)}
            className={`rounded-lg border p-2.5 text-left transition-colors ${
              isActive
                ? 'border-[var(--status-info-border)] bg-[var(--status-info-surface)]'
                : 'border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] hover:border-[var(--status-info-border)]'
            }`}
          >
            <div className="text-[10px] font-semibold uppercase tracking-wide text-[var(--color-text-secondary)]">
              {card.label}
            </div>
            <div className={`mt-1 text-lg font-bold ${card.tone}`}>{card.value}</div>
          </button>
        );
      })}
    </div>
  );
}
