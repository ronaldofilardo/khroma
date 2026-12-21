'use client';

type Props = {
  readonly inTransitCount?: number;
  readonly canEscalate: boolean;
  readonly isRefreshing: boolean;
  readonly onOpenNewSuporteRequest: () => void;
  readonly onOpenReceiptDrawer: () => void;
  readonly onRefresh: () => void;
};

export function DistributorStockActionBar({
  inTransitCount, canEscalate, isRefreshing, onOpenNewSuporteRequest, onOpenReceiptDrawer, onRefresh,
}: Props) {
  const showCount = typeof inTransitCount === 'number' && inTransitCount > 0;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-2">
        {canEscalate && (
          <button
            type="button" onClick={onOpenNewSuporteRequest}
            className="rounded bg-[var(--accent-brand)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)] transition-colors"
          >
            + Solicitar ao Suporte
          </button>
        )}
        <button
          type="button" onClick={onOpenReceiptDrawer}
          className="rounded border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] px-3 py-1.5 text-xs font-bold text-[var(--status-pending-text)] hover:opacity-90 transition-opacity"
        >
          {showCount ? `Confirmar Recebimentos (${inTransitCount})` : 'Confirmar Recebimentos'}
        </button>
      </div>
      <button
        type="button" disabled={isRefreshing} onClick={onRefresh}
        className="rounded border border-[var(--color-border-subtle)] px-2.5 py-1.5 text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] disabled:opacity-50"
      >
        {isRefreshing ? 'Atualizando...' : 'Atualizar'}
      </button>
    </div>
  );
}
