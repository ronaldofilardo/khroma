import type { EquipmentItemDto } from '../types';

export function getFulfillSubmitLabel(isPending: boolean, selectedCount: number, remaining: number): string {
  if (isPending) return 'Despachando...';
  if (selectedCount > 0 && selectedCount < remaining) {
    return `Despachar ${selectedCount} un (Parcial: restam ${remaining - selectedCount})`;
  }
  return `Despachar ${selectedCount} Equipamento(s) e Concluir`;
}

export function FulfillStockSelection({
  equipment,
  selectedSerials,
  onToggleSerial,
  maxSelectable,
}: {
  readonly equipment: readonly EquipmentItemDto[];
  readonly selectedSerials: readonly string[];
  readonly onToggleSerial: (serial: string) => void;
  readonly maxSelectable?: number;
}) {
  return (
    <div className="max-h-40 overflow-y-auto divide-y divide-[var(--color-border-subtle)] border rounded p-2">
      {equipment.map((stockEquipment) => {
        const isChecked = selectedSerials.includes(stockEquipment.serialNumber);
        const isDisabled = Boolean(maxSelectable && !isChecked && selectedSerials.length >= maxSelectable);
        return (
          <label
            key={stockEquipment.id}
            className="flex items-center gap-3 py-1.5 px-2 hover:bg-[var(--color-surface-subtle)] cursor-pointer text-xs"
          >
            <input
              type="checkbox"
              checked={isChecked}
              disabled={isDisabled}
              onChange={() => onToggleSerial(stockEquipment.serialNumber)}
              className="rounded text-[var(--status-info-text)]"
            />
            <span className="font-mono font-bold text-[var(--color-text-primary)]">{stockEquipment.serialNumber}</span>
          </label>
        );
      })}
    </div>
  );
}
