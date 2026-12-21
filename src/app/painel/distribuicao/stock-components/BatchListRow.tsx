'use client';

import type { BatchItemDto } from '../stock-types';
import { BatchStatusBadge } from './BatchStatusBadge';

export function BatchListRow({
  batch,
  onSelect,
}: {
  readonly batch: BatchItemDto;
  readonly onSelect: (batch: BatchItemDto) => void;
}) {
  const total = batch.totalCount ?? batch.inventories.length;
  const central = batch.centralCount ?? batch.inventories.filter((entry) => entry.status === 'EM_ESTOQUE').length;
  const distributed = total - central;
  const isCompleted = batch.status === 'CONCLUIDO' || total >= batch.expectedQuantity;

  return (
    <tr className="hover:bg-[var(--color-surface-subtle)]">
      <td className="py-3 font-mono font-bold text-[var(--color-text-primary)]">{batch.code}</td>
      <td className="py-3 font-mono text-[var(--color-text-secondary)]">
        {batch.supplierInvoiceNumber || '—'}
      </td>
      <td className="py-3">
        <BatchStatusBadge status={batch.status} currentCount={total} expectedQuantity={batch.expectedQuantity} />
      </td>
      <td className="py-3 text-[var(--color-text-primary)]">{batch.supplier.name}</td>
      <td className="py-3">
        <span className="rounded bg-[var(--status-active-surface)] px-2 py-0.5 text-[var(--status-active-text)] font-bold">{central}</span>
      </td>
      <td className="py-3">
        <span className="rounded bg-[var(--status-info-surface)] px-2 py-0.5 text-[var(--status-info-text)] font-bold">{distributed}</span>
      </td>
      <td className="py-3 text-[var(--color-text-secondary)]">
        {new Date(batch.receivedAt).toLocaleDateString('pt-BR')}
      </td>
      <td className="py-3 text-right">
        {!isCompleted ? (
          <button
            type="button"
            onClick={() => onSelect(batch)}
            className="rounded border border-[var(--status-info-border)] bg-[var(--status-info-surface)] px-2 py-1 text-[11px] font-semibold text-[var(--status-info-text)] hover:bg-[var(--status-info-surface)] transition-colors"
          >
            + Inserir Seriais
          </button>
        ) : (
          <span className="text-[11px] text-[var(--color-text-muted)] italic">Finalizado</span>
        )}
      </td>
    </tr>
  );
}
