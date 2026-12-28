'use client';

import type { StockDetailMovementDto } from '@/modules/equipment/server/stock-tracking-detail-types';
import { Heading } from '@/design-system/typography/heading';

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

export function StockSerialTimelineSection({
  movements,
}: {
  readonly movements: readonly StockDetailMovementDto[];
}) {
  return (
    <section className="space-y-2">
      <Heading as="h3" variant="eyebrow" className="text-[var(--text-secondary)]">
        Linha do Tempo & Documentos de Envio ({movements.length})
      </Heading>
      {movements.length === 0 ? (
        <p className="rounded border border-dashed border-[var(--color-border-subtle)] p-3 text-xs text-[var(--color-text-muted)]">
          Nenhuma movimentação registrada para esta série.
        </p>
      ) : (
        <ol className="space-y-2 border-l-2 border-[var(--color-border-subtle)] pl-3">
          {movements.map((mov) => (
            <li key={mov.id} className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-[var(--color-text-primary)]">
                  {mov.fromStatus ? `${mov.fromStatus} → ${mov.toStatus}` : mov.toStatus}
                </span>
                <span className="text-xs text-[var(--color-text-muted)]">
                  {formatDateTime(mov.occurredAtIso)}
                </span>
              </div>
              {(mov.fromOrgName || mov.toOrgName) && (
                <div className="mt-1 text-xs text-[var(--color-text-secondary)]">
                  {mov.fromOrgName ?? 'Central'} → {mov.toOrgName ?? 'Central'}
                </div>
              )}
              {(mov.requestCode || mov.dispatchDocNumber) && (
                <div className="mt-1 flex flex-wrap gap-2 text-xs font-medium text-[var(--color-text-primary)]">
                  {mov.requestCode && <span>Pedido: {mov.requestCode}</span>}
                  {mov.dispatchDocNumber && <span>NF/Doc Remessa: {mov.dispatchDocNumber}</span>}
                </div>
              )}
              {mov.reason && (
                <p className="mt-1 text-xs text-[var(--color-text-muted)]">{mov.reason}</p>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
