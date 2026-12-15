'use client';

import Link from 'next/link';

export type OperationsDrawerMode = 'batches' | 'dispatch' | null;

type Props = {
  readonly openBatchesCount: number;
  readonly pendingDispatchCount: number;
  readonly isRefreshing: boolean;
  readonly fetchedAtIso: string;
  readonly onOpenCreateBatch: () => void;
  readonly onOpenOperations: (mode: Exclude<OperationsDrawerMode, null>) => void;
  readonly onRefresh: () => void;
};

function formatTimeLabel(iso: string): string {
  return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export function StockTopActionBar({
  openBatchesCount,
  pendingDispatchCount,
  isRefreshing,
  fetchedAtIso,
  onOpenCreateBatch,
  onOpenOperations,
  onRefresh,
}: Props) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-4 py-3 shadow-sm">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onOpenCreateBatch}
          className="rounded bg-[var(--accent-brand)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)] transition-colors"
        >
          + Novo Lote
        </button>
        <Link
          href="/painel/estoque/scanner"
          className="rounded border border-[var(--color-border-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text-primary)] hover:bg-[var(--color-surface-subtle)] transition-colors"
        >
          Scanner de Entrada
        </Link>
        <button
          type="button"
          onClick={() => onOpenOperations('batches')}
          className="inline-flex items-center gap-1.5 rounded border border-[var(--color-border-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text-primary)] hover:bg-[var(--color-surface-subtle)] transition-colors"
        >
          <span>Lotes em Aberto</span>
          <span className="rounded-full bg-[var(--color-surface-subtle)] px-1.5 py-0.5 text-[10px] font-bold">
            {openBatchesCount}
          </span>
        </button>
        <button
          type="button"
          onClick={() => onOpenOperations('dispatch')}
          className={`inline-flex items-center gap-1.5 rounded border px-3 py-1.5 text-xs font-semibold transition-colors ${
            pendingDispatchCount > 0
              ? 'border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] text-[var(--status-pending-text)]'
              : 'border-[var(--color-border-subtle)] text-[var(--color-text-primary)] hover:bg-[var(--color-surface-subtle)]'
          }`}
        >
          <span>Expedição & Comodato</span>
          <span className="rounded-full bg-[var(--color-surface)] px-1.5 py-0.5 text-[10px] font-bold">
            {pendingDispatchCount}
          </span>
        </button>
      </div>

      <div className="flex items-center gap-3">
        <span className="text-[11px] text-[var(--color-text-muted)]">
          Atualizado às {formatTimeLabel(fetchedAtIso)}
        </span>
        <button
          type="button"
          onClick={onRefresh}
          disabled={isRefreshing}
          aria-busy={isRefreshing}
          className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text-primary)] hover:bg-[var(--color-surface-subtle)] disabled:opacity-50 transition-colors"
        >
          {isRefreshing ? 'Atualizando...' : 'Atualizar'}
        </button>
      </div>
    </div>
  );
}
