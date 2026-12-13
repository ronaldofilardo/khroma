'use client';

import { useState } from 'react';
import type {
  RequestCoverageStatus,
  RequestReceiptSummary,
} from '@/modules/equipment/domain/request-receipt-summary-rules';

const COVERAGE_BADGE: Record<RequestCoverageStatus, { readonly label: string; readonly tone: string }> = {
  AGUARDANDO: { label: 'Aguardando', tone: 'border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--text-secondary)]' },
  EM_TRANSITO: { label: 'Em trânsito', tone: 'border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] text-[var(--status-pending-text)]' },
  PARCIAL: { label: 'Parcial', tone: 'border-[var(--status-info-border)] bg-[var(--status-info-surface)] text-[var(--status-info-text)]' },
  COMPLETO: { label: 'Completo', tone: 'border-[var(--status-active-border)] bg-[var(--status-active-surface)] text-[var(--status-active-text)]' },
};

const SERIAL_STATUS_LABELS: Record<string, string> = {
  EM_TRANSITO_INTEGRADOR: 'Em trânsito',
  CONSIGNADO_INTEGRADOR: 'Em mãos',
  INSTALADO: 'Instalado',
  RMA_DEFEITO: 'RMA',
  BAIXADO: 'Baixado',
};

type CellProps = {
  readonly summary: RequestReceiptSummary;
  readonly requestCode?: string;
  readonly onNavigateToStock?: (code: string) => void;
};

export function RequestFulfillmentCell({ summary, requestCode, onNavigateToStock }: CellProps) {
  const [expanded, setExpanded] = useState(false);
  const badge = COVERAGE_BADGE[summary.coverageStatus];
  const unitLabel = summary.isKit ? 'kit' : 'un';

  return (
    <div className="flex flex-col items-start gap-1">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="font-mono font-bold text-[var(--color-text-primary)]">
          {summary.receivedCount}/{summary.requestedQuantity} {unitLabel}
        </span>
        <span className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${badge.tone}`}>
          {badge.label}
          {summary.inTransitCount > 0 && summary.coverageStatus !== 'COMPLETO' ? ` (${summary.inTransitCount} tr.)` : ''}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {summary.serials.length > 0 && (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="text-[10px] font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
          >
            {expanded ? '▾' : '▸'} {summary.serials.length} S/N(s)
          </button>
        )}
        {summary.inHandsCount > 0 && requestCode && onNavigateToStock && (
          <button
            type="button"
            onClick={() => onNavigateToStock(requestCode)}
            className="rounded border border-[var(--status-active-border)] bg-[var(--status-active-surface)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--status-active-text)] hover:bg-[var(--status-active-surface)]"
          >
            Ver em mãos ({summary.inHandsCount})
          </button>
        )}
      </div>

      {expanded && summary.serials.length > 0 && (
        <ul className="flex max-h-28 flex-col gap-0.5 overflow-y-auto rounded border border-[var(--color-border-subtle)] bg-[var(--surface-inset)] p-1.5 text-[10px]">
          {summary.serials.map((serialEntry) => (
            <li key={serialEntry.serialNumber} className="flex items-center justify-between gap-2 font-mono">
              <span className="text-[var(--color-text-primary)]">{serialEntry.serialNumber}</span>
              <span className="text-[var(--color-text-secondary)]">
                {SERIAL_STATUS_LABELS[serialEntry.status] ?? serialEntry.status}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
