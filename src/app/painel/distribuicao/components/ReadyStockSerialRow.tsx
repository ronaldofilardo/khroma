'use client';

import type { EquipmentItemDto } from '../types';

type RowProps = {
  readonly equipment: EquipmentItemDto;
  readonly isChecked: boolean;
  readonly onToggle: (serial: string) => void;
};

export function ReadyStockSerialRow({ equipment, isChecked, onToggle }: RowProps) {
  return (
    <label className="flex items-center gap-3 py-2 px-2 hover:bg-[var(--color-surface-subtle)] cursor-pointer text-xs">
      <input
        type="checkbox"
        checked={isChecked}
        onChange={() => onToggle(equipment.serialNumber)}
        className="rounded text-blue-600"
      />
      <span className="font-mono font-bold text-[var(--color-text-primary)]">
        {equipment.serialNumber}
      </span>
      <span className="text-[var(--color-text-secondary)]">
        — {equipment.product.code} — {equipment.product.name}
      </span>
    </label>
  );
}
