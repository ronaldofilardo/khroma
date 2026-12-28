'use client';

import { useMemo, useState } from 'react';
import type { StockInventoryItemDto } from '../stock-types';
import { Label } from '@/design-system/typography/label';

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
  const [productFilter, setProductFilter] = useState('ALL');
  const productOptions = useMemo(() => {
    const byId = new Map<string, string>();
    for (const unit of units) byId.set(unit.product.id, unit.product.name);
    return Array.from(byId.entries()).sort((left, right) => left[1].localeCompare(right[1], 'pt-BR'));
  }, [units]);

  const visibleUnits =
    productFilter === 'ALL' ? units : units.filter((unit) => unit.product.id === productFilter);

  if (units.length === 0) {
    return (
      <div className="rounded border border-dashed border-[var(--color-border-subtle)] p-4 text-center text-xs text-[var(--color-text-muted)]">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {productOptions.length > 1 && (
        <div className="flex items-center gap-2 text-xs">
          <Label htmlFor="manualDispatchProductFilter" weight="semibold" className="text-[var(--color-text-secondary)]">
            Filtrar produto:
          </Label>
          <select
            id="manualDispatchProductFilter"
            value={productFilter}
            onChange={(event) => setProductFilter(event.target.value)}
            className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-2.5 py-1 text-xs text-[var(--color-text-primary)]"
          >
            <option value="ALL">Todos os produtos ({units.length})</option>
            {productOptions.map(([id, name]) => (
              <option key={id} value={id}>{name}</option>
            ))}
          </select>
        </div>
      )}
      <div className="max-h-44 overflow-y-auto divide-y divide-[var(--color-border-subtle)] border rounded p-2 bg-[var(--color-surface)]">
        {visibleUnits.map((record) => {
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
    </div>
  );
}
