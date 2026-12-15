'use client';

import type { ReopenedRequestSummary } from '@/modules/equipment/server/equipment-receipt-reopen-service';

type Props = {
  readonly reopenedRequests: readonly ReopenedRequestSummary[];
  readonly onDispatchNow?: (summary: ReopenedRequestSummary) => void;
};

export function ReceiptNextStepBanner({ reopenedRequests, onDispatchNow }: Props) {
  if (reopenedRequests.length === 0) return null;

  return (
    <div className="mb-4 rounded-lg border border-[var(--status-info-border)] bg-[var(--status-info-surface)] p-3.5 text-xs">
      <div className="font-bold text-[var(--status-info-text)] mb-2">
        Próximo passo: pedido(s) do Integrador liberado(s) para despacho
      </div>
      <div className="flex flex-col gap-2">
        {reopenedRequests.map((summary) => (
          <div
            key={summary.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-2"
          >
            <div className="flex flex-col gap-0.5">
              <span className="font-semibold text-[var(--text-primary)]">
                {summary.requestCode} — {summary.integratorName}
              </span>
              <span className="text-[11px] text-[var(--text-secondary)]">
                {summary.productName} · {summary.receivedSerials.length} serial(is) recebido(s):{' '}
                <span className="font-mono">{summary.receivedSerials.join(', ')}</span>
              </span>
            </div>
            {onDispatchNow && (
              <button
                type="button"
                onClick={() => onDispatchNow(summary)}
                className="rounded bg-[var(--accent-brand)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)] transition-colors"
              >
                Despachar agora →
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
