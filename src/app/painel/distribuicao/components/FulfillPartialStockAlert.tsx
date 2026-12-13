'use client';

type AlertProps = {
  readonly availableCount: number;
  readonly requestedCount: number;
  readonly onRequestSuporte?: () => void;
};

export function FulfillPartialStockAlert({
  availableCount,
  requestedCount,
  onRequestSuporte,
}: AlertProps) {
  const missingCount = Math.max(0, requestedCount - availableCount);
  if (availableCount === 0 || missingCount === 0) return null;

  return (
    <div className="mb-3 rounded border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] p-3 text-xs text-[var(--status-pending-text)] flex flex-col gap-2">
      <div className="flex items-start justify-between gap-2">
        <span>
          <strong className="font-bold text-[var(--status-pending-text)]">⚠ Estoque Parcial:</strong> Você possui{' '}
          <strong>{availableCount}</strong> de <strong>{requestedCount}</strong> unidade(s) solicitadas. O despacho parcial manterá o restante (<strong>{missingCount} un</strong>) pendente.
        </span>
      </div>
      {onRequestSuporte && (
        <button
          type="button"
          onClick={onRequestSuporte}
          className="self-start rounded bg-[var(--status-pending-surface)] border border-[var(--status-pending-border)] px-2.5 py-1 text-[11px] font-semibold text-[var(--status-pending-text)] hover:bg-[var(--status-pending-surface)] transition-colors"
        >
          Solicitar {missingCount} faltante(s) ao Suporte Central →
        </button>
      )}
    </div>
  );
}
