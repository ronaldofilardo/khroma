import type { EquipmentItemDto } from '../types';

export function FulfillStockSelection({
  equipment,
  selectedSerials,
  onToggleSerial,
}: {
  readonly equipment: readonly EquipmentItemDto[];
  readonly selectedSerials: readonly string[];
  readonly onToggleSerial: (serial: string) => void;
}) {
  return (
    <div className="max-h-40 overflow-y-auto divide-y divide-[var(--color-border-subtle)] border rounded p-2">
      {equipment.map((stockEquipment) => (
        <label
          key={stockEquipment.id}
          className="flex items-center gap-3 py-1.5 px-2 hover:bg-[var(--color-surface-subtle)] cursor-pointer text-xs"
        >
          <input
            type="checkbox"
            checked={selectedSerials.includes(stockEquipment.serialNumber)}
            onChange={() => onToggleSerial(stockEquipment.serialNumber)}
            className="rounded text-blue-600"
          />
          <span className="font-mono font-bold text-[var(--color-text-primary)]">{stockEquipment.serialNumber}</span>
        </label>
      ))}
    </div>
  );
}
