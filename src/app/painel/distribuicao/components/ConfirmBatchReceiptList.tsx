'use client';

import type { EquipmentItemDto } from '../types';

export function ConfirmBatchReceiptList({
  equipmentRecords,
  selectedSerials,
  onToggleSerial,
  onToggleAll,
}: {
  readonly equipmentRecords: readonly EquipmentItemDto[];
  readonly selectedSerials: readonly string[];
  readonly onToggleSerial: (serial: string) => void;
  readonly onToggleAll: () => void;
}) {
  const allSelected = selectedSerials.length === equipmentRecords.length;

  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <span className="font-semibold text-[var(--text-primary)]">
          Números de Série Conferidos ({selectedSerials.length} de {equipmentRecords.length}):
        </span>
        <button
          type="button"
          onClick={onToggleAll}
          className="text-[11px] font-semibold text-[var(--status-info-text)] hover:underline"
        >
          {allSelected ? 'Desmarcar todos' : 'Marcar todos'}
        </button>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-36 overflow-y-auto p-2 border border-[var(--border-subtle)] rounded bg-[var(--surface-inset)]">
        {equipmentRecords.map((equipment) => {
          const isChecked = selectedSerials.includes(equipment.serialNumber);
          return (
            <label
              key={equipment.id}
              className="flex items-center gap-1.5 font-mono text-[11px] font-bold text-[var(--text-primary)] cursor-pointer select-none"
            >
              <input
                type="checkbox"
                checked={isChecked}
                onChange={() => onToggleSerial(equipment.serialNumber)}
                className="rounded border-[var(--border-default)]"
              />
              <span>{equipment.serialNumber}</span>
            </label>
          );
        })}
      </div>
    </div>
  );
}
