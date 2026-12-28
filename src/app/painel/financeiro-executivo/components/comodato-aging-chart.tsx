import type { AgingBucketSummary, AgingBucketKey } from '@/modules/billing/domain/comodato-aging-rules';
import { formatCurrencyBrl } from './executive-format';
import { Heading } from '@/design-system/typography/heading';

const BUCKET_BAR_CLASS: Record<AgingBucketKey, string> = {
  'a-vencer': 'bg-[var(--status-active-text)]',
  '1-30': 'bg-[var(--status-pending-text)]',
  '31-60': 'bg-[var(--accent-trust)]',
  '61-90': 'bg-[var(--status-danger-text)]',
  '90+': 'bg-[var(--status-danger-text)]',
};

export function ComodatoAgingChart({
  buckets,
  inventoryCounts,
  openPurchaseOrdersCount,
}: {
  readonly buckets: readonly AgingBucketSummary[];
  readonly inventoryCounts: { readonly active: number; readonly reserved: number; readonly replacedRma: number };
  readonly openPurchaseOrdersCount: number;
}) {
  const maxAmount = Math.max(1, ...buckets.map((bucket) => bucket.amount));

  return (
    <section className="flex flex-col gap-4 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <Heading as="h2" variant="section">Aging de parcelas de comodato</Heading>
          <p className="text-xs text-[var(--text-muted)]">Separação por faixa de atraso para priorizar cobrança.</p>
        </div>
        <div className="flex flex-wrap gap-3 font-mono text-xs tabular-nums text-[var(--text-secondary)]">
          <span>Ativos: {inventoryCounts.active}</span>
          <span>Reservados: {inventoryCounts.reserved}</span>
          <span>RMA: {inventoryCounts.replacedRma}</span>
          <span>Compras abertas: {openPurchaseOrdersCount}</span>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        {buckets.map((bucket) => {
          const widthPercent = bucket.amount > 0 ? Math.max(2, Math.round((bucket.amount / maxAmount) * 100)) : 0;
          return (
            <div key={bucket.key} className="grid grid-cols-[128px_minmax(0,1fr)_130px] items-center gap-3 text-sm">
              <span className="text-[var(--text-secondary)]">{bucket.label}</span>
              <div className="h-3 w-full overflow-hidden rounded-[var(--radius-xs)] bg-[var(--surface-inset)]">
                <div
                  className={`h-full rounded-[var(--radius-xs)] ${BUCKET_BAR_CLASS[bucket.key]}`}
                  style={{ width: `${widthPercent}%` }}
                />
              </div>
              <span className="text-right font-mono text-xs tabular-nums text-[var(--text-primary)]">
                {formatCurrencyBrl(bucket.amount)} ({bucket.count})
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
