'use client';

type Props = {
  readonly inTransitCount: number;
  readonly isRefreshing: boolean;
  readonly onOpenRequestModal: () => void;
  readonly onOpenReceiptDrawer: () => void;
  readonly onRefresh: () => void;
};

export function IntegratorStockActionBar({
  inTransitCount, isRefreshing, onOpenRequestModal, onOpenReceiptDrawer, onRefresh,
}: Props) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button" onClick={onOpenRequestModal}
          className="rounded bg-[var(--accent-brand)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)] transition-colors"
        >
          + Solicitar Equipamentos / Kit
        </button>
        {inTransitCount > 0 && (
          <button
            type="button" onClick={onOpenReceiptDrawer}
            className="rounded border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] px-3 py-1.5 text-xs font-bold text-[var(--status-pending-text)] hover:opacity-90 transition-opacity"
          >
            Confirmar Recebimentos ({inTransitCount})
          </button>
        )}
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
