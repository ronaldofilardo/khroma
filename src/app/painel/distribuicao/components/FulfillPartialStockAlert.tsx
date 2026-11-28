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
    <div className="mb-3 rounded border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200 flex flex-col gap-2">
      <div className="flex items-start justify-between gap-2">
        <span>
          <strong className="font-bold text-amber-400">⚠ Estoque Parcial:</strong> Você possui{' '}
          <strong>{availableCount}</strong> de <strong>{requestedCount}</strong> unidade(s) solicitadas. O despacho parcial manterá o restante (<strong>{missingCount} un</strong>) pendente.
        </span>
      </div>
      {onRequestSuporte && (
        <button
          type="button"
          onClick={onRequestSuporte}
          className="self-start rounded bg-amber-600/20 border border-amber-500/40 px-2.5 py-1 text-[11px] font-semibold text-amber-300 hover:bg-amber-600/30 transition-colors"
        >
          Solicitar {missingCount} faltante(s) ao Suporte Central →
        </button>
      )}
    </div>
  );
}
