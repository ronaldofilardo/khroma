'use client';

import { Label } from '@/design-system/typography/label';
import type { KitEquipmentDraft } from './KitEquipmentDraft';
import { resizeUnitServiceIds } from './kit-unit-services';
import type { AvailableStockOption } from './kit-stock-availability';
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
  readonly value: Extract<KitEquipmentDraft, { kind: 'catalog' | 'catalogRequest' }>;
  readonly hasSelectedProduct: boolean;
  readonly stockOption: AvailableStockOption | undefined;
  readonly disabled: boolean;
  readonly onChange: (value: KitEquipmentDraft) => void;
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
          {stockOption?.remainingSerials.map((record) => {
            const kitLabel = record.bundleComponentSerials?.length
              ? ` (Kit +${record.bundleComponentSerials.length} câm.: ${record.bundleComponentSerials.join(', ')})`
              : '';
            return (
              <option key={record.serialNumber} value={record.serialNumber}>
                {record.serialNumber}{kitLabel}
              </option>
            );
          })}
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
        max={20}
        required
        disabled={disabled}
        value={value.quantity}
        className={`${INPUT_CLASS} font-mono`}
        onChange={(event) => onChange(resizeUnitServiceIds(value, Number(event.target.value) || 1))}
      />
    </div>
  );
}
