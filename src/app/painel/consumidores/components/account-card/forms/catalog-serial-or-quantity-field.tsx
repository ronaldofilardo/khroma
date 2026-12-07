'use client';

import { Label } from '@/design-system/typography/label';
import type { ComboEquipmentDraft } from './ComboEquipmentDraft';
import type { AvailableStockOption } from './combo-stock-availability';
import { INPUT_CLASS } from '../constants';

export function CatalogSerialOrQuantityField({
  id,
  value,
  hasSelectedProduct,
  stockOption,
  disabled,
  onChange,
}: {
  readonly id: string;
  readonly value: Extract<ComboEquipmentDraft, { kind: 'catalog' | 'catalogRequest' }>;
  readonly hasSelectedProduct: boolean;
  readonly stockOption: AvailableStockOption | undefined;
  readonly disabled: boolean;
  readonly onChange: (value: ComboEquipmentDraft) => void;
}) {
  if (value.kind === 'catalog') {
    return (
      <div>
        <Label htmlFor={`${id}-serial`}>Número de série</Label>
        <select
          id={`${id}-serial`}
          value={value.serialNumber}
          required
          disabled={disabled || !hasSelectedProduct}
          className={`${INPUT_CLASS} font-mono`}
          onChange={(event) => onChange({ ...value, serialNumber: event.target.value })}
        >
          <option value="">Selecione o serial</option>
          {stockOption?.remainingSerials.map((record) => (
            <option key={record.serialNumber} value={record.serialNumber}>
              {record.serialNumber}
            </option>
          ))}
        </select>
      </div>
    );
  }

  return (
    <div>
      <Label htmlFor={`${id}-qty`}>Quantidade (remessa)</Label>
      <input
        id={`${id}-qty`}
        type="number"
        min={1}
        max={100}
        required
        disabled={disabled}
        value={value.quantity}
        className={`${INPUT_CLASS} font-mono`}
        onChange={(event) =>
          onChange({
            ...value,
            quantity: Math.max(1, Math.min(100, Number(event.target.value) || 1)),
          })
        }
      />
    </div>
  );
}
