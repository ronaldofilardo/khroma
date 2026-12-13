'use client';

import { resolveActiveRequestCodes } from '@/modules/equipment/domain/request-link-rules';
import { RequestCodeBadge } from '@/app/painel/components/RequestCodeBadge';
import type { EquipmentItemDto } from '../types';

type RowProps = {
  readonly equipment: EquipmentItemDto;
  readonly isChecked: boolean;
  readonly onToggle: (serial: string) => void;
};

export function ReadyStockSerialRow({ equipment, isChecked, onToggle }: RowProps) {
  const { activeRequestCode, originRequestCode } = resolveActiveRequestCodes(equipment.status, equipment.fulfillments);

  return (
    <label className="flex flex-wrap items-center justify-between gap-2 py-2 px-2 hover:bg-[var(--color-surface-subtle)] cursor-pointer text-xs">
      <span className="flex items-center gap-3">
        <input
          type="checkbox"
          checked={isChecked}
          onChange={() => onToggle(equipment.serialNumber)}
          className="rounded text-[var(--status-info-text)]"
        />
        <span className="font-mono font-bold text-[var(--color-text-primary)]">{equipment.serialNumber}</span>
        <span className="text-[var(--color-text-secondary)]">— {equipment.product.code} — {equipment.product.name}</span>
      </span>
      {activeRequestCode && <RequestCodeBadge code={activeRequestCode} originCode={originRequestCode} />}
    </label>
  );
}
