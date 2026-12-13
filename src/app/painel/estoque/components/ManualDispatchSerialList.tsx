'use client';

import type { StockInventoryItemDto } from '../types';

type SerialListProps = {
  readonly units: readonly StockInventoryItemDto[];
  readonly selectedSerials: readonly string[];
  readonly maxSelectable?: number;
  readonly onToggleSerial: (serial: string) => void;
  readonly emptyMessage?: string;
};

export function ManualDispatchSerialList({
  units,
  selectedSerials,
  maxSelectable,
  onToggleSerial,
  emptyMessage = 'Nenhum equipamento disponível em EM_ESTOQUE.',
}: SerialListProps) {
  if (units.length === 0) {
    return (
      <div className="rounded border border-dashed border-[var(--color-border-subtle)] p-4 text-center text-xs text-[var(--color-text-muted)]">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="max-h-44 overflow-y-auto divide-y divide-[var(--color-border-subtle)] border rounded p-2 bg-[var(--color-surface)]">
      {units.map((record) => {
        const checked = selectedSerials.includes(record.serialNumber);
        const limitReached = !checked && maxSelectable !== undefined && selectedSerials.length >= maxSelectable;
        return (
          <label
            key={record.id}
            className="flex items-center gap-3 py-2 px-2 hover:bg-[var(--color-surface-subtle)] cursor-pointer text-xs"
          >
            <input
              type="checkbox"
              checked={checked}
              disabled={limitReached}
              onChange={() => onToggleSerial(record.serialNumber)}
              className="rounded text-[var(--status-info-text)]"
            />
            <span className="font-mono font-bold text-[var(--color-text-primary)]">{record.serialNumber}</span>
            <span className="text-[var(--color-text-secondary)]">
              — {record.product.name} (Lote: {record.batch?.code ?? 'Sem lote'}
              {record.batch?.supplierInvoiceNumber ? ` · NF ${record.batch.supplierInvoiceNumber}` : ''})
            </span>
          </label>
        );
      })}
    </div>
  );
}
