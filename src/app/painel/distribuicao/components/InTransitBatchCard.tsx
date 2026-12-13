'use client';

import { resolveActiveRequestCodes } from '@/modules/equipment/domain/request-link-rules';
import { RequestCodeBadge } from '@/app/painel/components/RequestCodeBadge';
import type { EquipmentItemDto } from '../types';

type BatchCardProps = {
  readonly batchCode: string;
  readonly batchEquipments: EquipmentItemDto[];
  readonly isPending: boolean;
  readonly formAction: (payload: FormData) => void;
  readonly onSelectBatch: (batchCode: string, records: EquipmentItemDto[]) => void;
};

export function InTransitBatchCard({
  batchCode, batchEquipments, isPending, formAction, onSelectBatch,
}: BatchCardProps) {
  return (
    <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-card)] p-4 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3 mb-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-[var(--text-secondary)]">Lote / Remessa:</span>
          <span className="font-mono font-bold text-xs bg-[var(--status-info-surface)] border border-[var(--status-info-border)] text-[var(--status-info-text)] px-2 py-0.5 rounded">{batchCode}</span>
          <span className="text-xs text-[var(--text-secondary)] ml-1">({batchEquipments.length} peças a conferir)</span>
        </div>
        <button
          type="button"
          onClick={() => onSelectBatch(batchCode, batchEquipments)}
          className="rounded-lg bg-[var(--accent-brand)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)] transition-colors shadow-sm self-start sm:self-auto"
        >
          📦 Conferir e Aceitar Lote Todo ({batchEquipments.length})
        </button>
      </div>

      <div className="flex flex-col gap-2">
        {batchEquipments.map((equipment) => {
          const { activeRequestCode, originRequestCode } = resolveActiveRequestCodes(equipment.status, equipment.fulfillments);
          const transportInvoice = equipment.movements?.[0]?.dispatchDocument?.documentNumber;
          return (
            <div key={equipment.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-inset)] transition-colors gap-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono font-bold text-xs text-[var(--text-primary)] bg-[var(--surface-inset)] border border-[var(--border-default)] px-2 py-0.5 rounded">{equipment.serialNumber}</span>
                <span className="text-xs text-[var(--text-secondary)] font-medium">— {equipment.product.name}</span>
                {activeRequestCode && <RequestCodeBadge code={activeRequestCode} originCode={originRequestCode} />}
                {transportInvoice && (
                  <span className="rounded bg-[var(--status-info-surface)] border border-[var(--status-info-border)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--status-info-text)]">
                    NF Remessa: {transportInvoice}
                  </span>
                )}
                <span className="rounded bg-[var(--surface-inset)] border border-[var(--border-default)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                  {originRequestCode
                    ? 'Boleto de comodato emitido ao Integrador'
                    : 'Boleto será emitido ao despachar ao Integrador'}
                </span>
              </div>
              <form action={formAction}>
                <input type="hidden" name="serialNumbers" value={equipment.serialNumber} />
                <input type="hidden" name="stage" value="GESTOR" />
                <button type="submit" disabled={isPending} className="rounded-md border border-[var(--status-active-border)] bg-[var(--status-active-surface)] px-3 py-1 text-xs font-semibold text-[var(--status-active-text)] hover:opacity-90 transition-colors">
                  Aceitar Unidade
                </button>
              </form>
            </div>
          );
        })}
      </div>
    </div>
  );
}
