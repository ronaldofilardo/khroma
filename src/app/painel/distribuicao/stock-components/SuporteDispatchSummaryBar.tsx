'use client';

import type { DispatchShipmentStatus } from '@/modules/equipment/domain/suporte-dispatch-status-rules';

type SummaryCounts = {
  readonly pending: number;
  readonly dispatchedWithoutInvoice: number;
  readonly inTransit: number;
  readonly delivered: number;
};

export function SuporteDispatchSummaryBar({
  summary,
  shipmentStatus,
  withoutInvoiceOnly,
  onSelectPreset,
}: {
  readonly summary: SummaryCounts;
  readonly shipmentStatus: 'ALL' | DispatchShipmentStatus;
  readonly withoutInvoiceOnly: boolean;
  readonly onSelectPreset: (nextStatus: 'ALL' | DispatchShipmentStatus, nextWithoutNf: boolean) => void;
}) {
  const pills = [
    { key: 'PENDENTE', label: 'Pendentes', count: summary.pending, active: shipmentStatus === 'PENDENTE' && !withoutInvoiceOnly, nextStatus: 'PENDENTE' as const, nextNoNf: false, tone: 'text-[var(--status-pending-text)]' },
    { key: 'NO_NF', label: 'Expedidos sem NF', count: summary.dispatchedWithoutInvoice, active: withoutInvoiceOnly, nextStatus: 'ALL' as const, nextNoNf: true, tone: 'text-[var(--status-danger-text)]' },
    { key: 'EM_TRANSITO', label: 'Em Trânsito', count: summary.inTransit, active: shipmentStatus === 'EM_TRANSITO' && !withoutInvoiceOnly, nextStatus: 'EM_TRANSITO' as const, nextNoNf: false, tone: 'text-[var(--status-info-text)]' },
    { key: 'ENTREGUE', label: 'Entregues', count: summary.delivered, active: shipmentStatus === 'ENTREGUE' && !withoutInvoiceOnly, nextStatus: 'ENTREGUE' as const, nextNoNf: false, tone: 'text-[var(--status-active-text)]' },
  ];

  return (
    <div className="mb-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
      {pills.map((pill) => (
        <button
          key={pill.key}
          type="button"
          aria-pressed={pill.active}
          onClick={() => onSelectPreset(pill.active ? 'ALL' : pill.nextStatus, pill.active ? false : pill.nextNoNf)}
          className={`rounded-lg border p-2.5 text-left transition-colors ${
            pill.active
              ? 'border-[var(--status-info-border)] bg-[var(--status-info-surface)]'
              : 'border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] hover:border-[var(--status-info-border)]'
          }`}
        >
          <div className="text-[10px] font-semibold uppercase tracking-wide text-[var(--color-text-secondary)]">
            {pill.label}
          </div>
          <div className={`mt-1 text-lg font-bold ${pill.tone}`}>{pill.count}</div>
        </button>
      ))}
    </div>
  );
}
