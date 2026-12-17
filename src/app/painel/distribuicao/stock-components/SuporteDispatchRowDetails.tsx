'use client';

import { EquipmentTimelineButton } from '@/app/painel/components/EquipmentTimelineButton';
import { RequestCodeBadge } from '@/app/painel/components/RequestCodeBadge';
import { getRequestStatusDisplay } from '@/modules/equipment/domain/request-partition-rules';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';

export function SuporteDispatchRowDetails({
  requests,
  onFulfill,
  onReject,
}: {
  readonly requests: readonly EquipmentRequestDto[];
  readonly onFulfill: (req: EquipmentRequestDto) => void;
  readonly onReject: (req: EquipmentRequestDto) => void;
}) {
  const fulfillments = requests.flatMap((req) =>
    (req.fulfillments ?? []).map((entry) => ({ requestCode: req.requestCode, ...entry.inventory })),
  );

  return (
    <tr className="bg-[var(--color-surface-subtle)]/50 text-[11px]">
      <td colSpan={7} className="px-4 py-3 space-y-2">
        {requests.length > 1 && (
          <div className="space-y-1">
            <p className="font-bold text-[var(--color-text-primary)]">Itens do Grupo / Kit ({requests.length}):</p>
            <div className="flex flex-col gap-1">
              {requests.map((req) => (
                <div key={req.id} className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-2.5 py-1.5">
                  <span className="flex items-center gap-2">
                    <RequestCodeBadge code={req.requestCode} originCode={req.originRequest?.requestCode} />
                    <span className="font-semibold text-[var(--color-text-primary)]">{req.product.code} — {req.product.name} ({req.quantity} un)</span>
                  </span>
                  {req.status === 'PENDENTE' ? (
                    <span className="flex gap-1.5">
                      <button type="button" disabled={Boolean(req.isKit)} onClick={() => onFulfill(req)} className="rounded bg-[var(--accent-brand)] px-2 py-0.5 font-semibold text-[var(--accent-brand-contrast)] disabled:opacity-40">Atender</button>
                      <button type="button" onClick={() => onReject(req)} className="rounded border border-[var(--status-danger-border)] px-2 py-0.5 font-semibold text-[var(--status-danger-text)]">Recusar</button>
                    </span>
                  ) : (
                    <span className="text-[var(--color-text-secondary)]">{getRequestStatusDisplay(req.status).label}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-2 items-center">
          <strong className="text-[var(--color-text-primary)]">S/Ns expedidos:</strong>
          {fulfillments.length === 0 ? (
            <span className="text-[var(--color-text-muted)]">Nenhum serial vinculado ainda.</span>
          ) : (
            fulfillments.map((unit) => (
              <span key={unit.serialNumber} className="inline-flex items-center gap-1.5 rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-2 py-0.5">
                <span className="font-mono font-bold text-[var(--color-text-primary)]">{unit.serialNumber}</span>
                {unit.batch && <span className="text-[var(--color-text-secondary)]">({unit.batch.code}{unit.batch.supplierInvoiceNumber ? ` · NF ${unit.batch.supplierInvoiceNumber}` : ''})</span>}
                <EquipmentTimelineButton serialNumber={unit.serialNumber} />
              </span>
            ))
          )}
        </div>

        {requests.some((req) => req.notes || req.responseNotes) && (
          <div className="text-[var(--color-text-secondary)]">
            <strong className="text-[var(--color-text-primary)]">Notas:</strong>{' '}
            {requests.map((req) => [req.notes, req.responseNotes].filter(Boolean).join(' · ')).filter(Boolean).join(' | ')}
          </div>
        )}
      </td>
    </tr>
  );
}
