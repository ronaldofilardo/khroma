'use client';

type ZeroStockProps = {
  readonly productName: string;
  readonly onClose: () => void;
  readonly onOpenReject?: () => void;
  readonly onRequestSuporte?: () => void;
};

export function FulfillZeroStockAlert({
  productName,
  onClose,
  onOpenReject,
  onRequestSuporte,
}: ZeroStockProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="rounded border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-400">
        <p className="font-bold">❌ Estoque local zerado para este modelo</p>
        <p className="mt-1 text-[11px] text-[var(--color-text-secondary)]">
          Você possui 0 unidades de &quot;{productName}&quot; disponíveis no estoque da Seção 2.
          Para atender, solicite uma remessa à Khroma ou recuse o pedido informando a previsão.
        </p>
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        {onRequestSuporte && (
          <button
            type="button"
            onClick={onRequestSuporte}
            className="rounded bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors"
          >
            + Solicitar Remessa à Khroma
          </button>
        )}
        {onOpenReject && (
          <button
            type="button"
            onClick={onOpenReject}
            className="rounded border border-red-400/40 px-3 py-1.5 text-xs font-semibold text-red-400 hover:bg-red-500/10"
          >
            Recusar Pedido
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          className="rounded border border-[var(--color-border-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-subtle)]"
        >
          Fechar
        </button>
      </div>
    </div>
  );
}
