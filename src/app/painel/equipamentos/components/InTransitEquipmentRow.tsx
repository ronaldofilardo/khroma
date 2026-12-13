'use client';

import { resolveActiveRequestCodes } from '@/modules/equipment/domain/request-link-rules';
import { RequestCodeBadge } from '@/app/painel/components/RequestCodeBadge';
import type { EquipmentItemDto } from '../types';

type RowProps = {
  readonly equipment: EquipmentItemDto;
  readonly onOpenKitModal: (eq: EquipmentItemDto) => void;
  readonly formAction: (payload: FormData) => void;
  readonly isPending: boolean;
};

export function InTransitEquipmentRow({ equipment, onOpenKitModal, formAction, isPending }: RowProps) {
  const isKit = Boolean(equipment.bundleComponents && equipment.bundleComponents.length > 0);
  const { activeRequestCode } = resolveActiveRequestCodes(equipment.status, equipment.fulfillments);
  const transportInvoice = equipment.movements?.[0]?.dispatchDocument?.documentNumber;

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between py-2 gap-2">
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-mono font-bold text-xs text-[var(--text-primary)]">{equipment.serialNumber}</span>
        <span className="text-xs text-[var(--text-secondary)]">— {equipment.product.name}</span>
        {activeRequestCode && <RequestCodeBadge code={activeRequestCode} />}
        {transportInvoice && (
          <span className="rounded bg-[var(--status-info-surface)] border border-[var(--status-info-border)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--status-info-text)]">
            NF Remessa: {transportInvoice}
          </span>
        )}
        {isKit && (
          <span className="rounded bg-[var(--status-info-surface)] text-[var(--status-info-text)] text-[10px] font-bold px-1.5 py-0.5">
            📦 Kit ({equipment.bundleComponents?.length} câmeras)
          </span>
        )}
      </div>

      {isKit ? (
        <button
          type="button"
          onClick={() => onOpenKitModal(equipment)}
          className="rounded bg-[var(--accent-brand)] px-2.5 py-1 text-xs font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)] transition-colors"
        >
          🔍 Conferir Kit
        </button>
      ) : (
        <form action={formAction}>
          <input type="hidden" name="serialNumbers" value={equipment.serialNumber} />
          <input type="hidden" name="stage" value="INTEGRADOR" />
          <button
            type="submit"
            disabled={isPending}
            className="rounded border border-[var(--status-active-border)] px-2.5 py-1 text-xs font-semibold text-[var(--status-active-text)] hover:bg-[var(--status-active-surface)] transition-colors"
          >
            Aceitar Unidade
          </button>
        </form>
      )}
    </div>
  );
}
