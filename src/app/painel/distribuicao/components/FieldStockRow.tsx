'use client';

import { resolveActiveRequestCodes } from '@/modules/equipment/domain/request-link-rules';
import { RequestCodeBadge } from '@/app/painel/components/RequestCodeBadge';
import { EquipmentTimelineButton } from '@/app/painel/components/EquipmentTimelineButton';
import { StatusBadge } from './StatusBadge';
import { RETURNABLE_FIELD_STATUSES } from '../distributor-view-counts';
import type { EquipmentItemDto } from '../types';

type RowProps = {
  readonly equipment: EquipmentItemDto;
  readonly isPending: boolean;
  readonly formAction: (payload: FormData) => void;
};

export function FieldStockRow({ equipment, isPending, formAction }: RowProps) {
  const { activeRequestCode, originRequestCode } = resolveActiveRequestCodes(equipment.status, equipment.fulfillments);

  return (
    <tr className="hover:bg-[var(--color-surface-subtle)]">
      <td className="py-3 font-mono font-bold text-[var(--color-text-primary)]">{equipment.serialNumber}</td>
      <td className="py-3 text-[var(--color-text-primary)]">{equipment.product.code} — {equipment.product.name}</td>
      <td className="py-3"><RequestCodeBadge code={activeRequestCode} originCode={originRequestCode} /></td>
      <td className="py-3"><StatusBadge status={equipment.status} /></td>
      <td className="py-3 text-[var(--color-text-secondary)]">
        {equipment.assignedOrg?.name ?? '—'}
        {equipment.currentConsumerAccount?.name ? ` (${equipment.currentConsumerAccount.name})` : ''}
      </td>
      <td className="py-3 text-[var(--color-text-secondary)]">
        Mês {equipment.comodatoMonthsElapsed} / {equipment.comodatoMonthsTotal}
      </td>
      <td className="py-3 text-right">
        <div className="inline-flex items-center gap-2">
          <EquipmentTimelineButton serialNumber={equipment.serialNumber} />
          {RETURNABLE_FIELD_STATUSES.includes(equipment.status) && (
            <form action={formAction} className="inline-block">
              <input type="hidden" name="serialNumber" value={equipment.serialNumber} />
              <button
                type="submit"
                disabled={isPending}
                className="rounded border border-[var(--status-danger-border)] px-2 py-1 text-xs font-semibold text-[var(--status-danger-text)] hover:bg-[var(--status-danger-surface)] disabled:opacity-50 transition-colors"
              >
                {isPending ? 'Devolvendo...' : 'Registrar Devolução'}
              </button>
            </form>
          )}
        </div>
      </td>
    </tr>
  );
}
