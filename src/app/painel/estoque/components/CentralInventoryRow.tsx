'use client';

import { StockStatusBadge } from './StockStatusBadge';
import { RequestCodeBadge } from '@/app/painel/components/RequestCodeBadge';
import { EquipmentTimelineButton } from '@/app/painel/components/EquipmentTimelineButton';
import type { StockInventoryItemDto } from '../types';

export function CentralInventoryRow({
  record,
  activeRequestCode,
  originRequestCode,
}: {
  readonly record: StockInventoryItemDto;
  readonly activeRequestCode: string | null;
  readonly originRequestCode: string | null;
}) {
  return (
    <tr className="hover:bg-[var(--color-surface-subtle)]">
      <td className="py-3 font-mono font-bold text-[var(--color-text-primary)]">
        {record.serialNumber}
        <div className="font-sans text-[11px] font-normal text-[var(--color-text-secondary)]">
          {record.product.code} — {record.product.name}
        </div>
      </td>
      <td className="py-3 font-mono text-[var(--color-text-secondary)]">{record.batch?.code ?? '—'}</td>
      <td className="py-3">
        <RequestCodeBadge code={activeRequestCode} originCode={originRequestCode} />
      </td>
      <td className="py-3"><StockStatusBadge status={record.status} /></td>
      <td className="py-3 text-[var(--color-text-primary)]">{record.distributorOrg?.name ?? '—'}</td>
      <td className="py-3 text-[var(--color-text-primary)]">{record.assignedOrg?.name ?? '—'}</td>
      <td className="py-3 text-[var(--color-text-primary)]">{record.currentConsumerAccount?.name ?? '—'}</td>
      <td className="py-3 text-[var(--color-text-secondary)]">{record.comodatoMonthsElapsed} / {record.comodatoMonthsTotal}m</td>
      <td className="py-3 text-right"><EquipmentTimelineButton serialNumber={record.serialNumber} /></td>
    </tr>
  );
}
