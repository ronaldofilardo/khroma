'use client';

import Link from 'next/link';

type Props = {
  readonly isRefreshing: boolean;
  readonly fetchedAtIso: string;
  readonly onOpenCreateBatch: () => void;
  readonly onRefresh: () => void;
};

function formatTimeLabel(iso: string): string {
  return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export function StockTopActionBar({
  isRefreshing, fetchedAtIso, onOpenCreateBatch, onRefresh,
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
          href="/painel/distribuicao/scanner"
          className="rounded border border-[var(--color-border-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text-primary)] hover:bg-[var(--color-surface-subtle)] transition-colors"
        >
          Scanner de Entrada
        </Link>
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
