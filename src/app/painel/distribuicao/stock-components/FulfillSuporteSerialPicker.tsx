'use client';

import type { StockInventoryItemDto } from '../stock-types';

export function FulfillSuporteSerialPicker({
  matching,
  selectedSerials,
  remaining,
  onToggleSerial,
}: {
  readonly matching: readonly StockInventoryItemDto[];
  readonly selectedSerials: readonly string[];
  readonly remaining: number;
  readonly onToggleSerial: (serial: string) => void;
}) {
  return (
    <div className="max-h-48 overflow-y-auto divide-y divide-[var(--color-border-subtle)] border rounded p-2">
      {matching.map((stockRecord) => {
        const checked = selectedSerials.includes(stockRecord.serialNumber);
        const disabled = !checked && selectedSerials.length >= remaining;
        return (
          <label
            key={stockRecord.id}
            className="flex items-center justify-between gap-3 py-1.5 px-2 hover:bg-[var(--color-surface-subtle)] cursor-pointer text-xs"
          >
            <span className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={checked}
                disabled={disabled}
                onChange={() => onToggleSerial(stockRecord.serialNumber)}
                className="rounded text-[var(--status-info-text)]"
              />
              <span className="font-mono font-bold text-[var(--color-text-primary)]">{stockRecord.serialNumber}</span>
            </span>
            <span className="text-[11px] text-[var(--color-text-secondary)]">
              Lote: {stockRecord.batch?.code ?? 'Avulso'}
              {stockRecord.batch?.supplierInvoiceNumber ? ` · NF ${stockRecord.batch.supplierInvoiceNumber}` : ''}
            </span>
          </label>
        );
      })}
    </div>
  );
}
