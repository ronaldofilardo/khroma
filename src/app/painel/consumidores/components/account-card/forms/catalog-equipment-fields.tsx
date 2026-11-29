'use client';

import { Label } from '@/design-system/typography/label';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { ComboEquipmentDraft } from './ComboEquipmentDraft';
import { formatMonthlyPrice } from '@/app/painel/consumidores/utils/formatters';
import { CatalogModelSelect } from './catalog-model-select';
import { INPUT_CLASS } from '../constants';

/** Campos do membro Khroma: modelo, S/N, identificação e ativação. */
export function CatalogEquipmentFields({
  id,
  value,
  products,
  disabled,
  onChange,
}: {
  readonly id: string;
  readonly value: Extract<ComboEquipmentDraft, { kind: 'catalog' }>;
  readonly products: readonly ProductOptionDto[];
  readonly disabled: boolean;
  readonly onChange: (value: ComboEquipmentDraft) => void;
}) {
  const selectedProduct = products.find((product) => product.id === value.productId);
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)_minmax(0,1fr)]">
      <CatalogModelSelect
        id={id}
        value={value}
        products={products}
        disabled={disabled}
        onChange={onChange}
      />
      <div>
        <Label htmlFor={`${id}-serial`}>Número de série</Label>
        <select
          id={`${id}-serial`}
          value={value.serialNumber}
          required
          disabled={disabled || selectedProduct === undefined}
          className={`${INPUT_CLASS} font-mono`}
          onChange={(event) => onChange({ ...value, serialNumber: event.target.value })}
        >
          <option value="">Selecione o serial</option>
          {selectedProduct?.availableSerials?.map((record) => (
            <option key={record.serialNumber} value={record.serialNumber}>
              {record.serialNumber}
            </option>
          ))}
        </select>
      </div>
      <div>
        <Label htmlFor={`${id}-description`}>Identificação / local</Label>
        <input
          id={`${id}-description`}
          required
          minLength={2}
          maxLength={200}
          value={value.description}
          disabled={disabled}
          className={INPUT_CLASS}
          onChange={(event) => onChange({ ...value, description: event.target.value })}
          placeholder="Ex.: Totem da portaria"
        />
      </div>
      <div className="flex items-center justify-between gap-3 sm:col-span-3">
        <span className="text-xs text-[var(--text-secondary)]">
          {selectedProduct === undefined
            ? 'Somente equipamentos homologados e com preço podem ser ativados.'
            : `Preço: ${formatMonthlyPrice(selectedProduct.currentPrice)}`}
        </span>
        <label className="flex shrink-0 cursor-pointer items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={value.status === 'LIGADO'}
            disabled={disabled || selectedProduct?.currentPrice == null}
            className="accent-[var(--color-primary)]"
            onChange={(event) =>
              onChange({ ...value, status: event.target.checked ? 'LIGADO' : 'DESLIGADO' })
            }
          />
          Ativar
        </label>
      </div>
    </div>
  );
}
