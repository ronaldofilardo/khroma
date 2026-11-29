'use client';

import { Label } from '@/design-system/typography/label';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { ComboEquipmentDraft } from './ComboEquipmentDraft';
import { formatMonthlyPrice } from '@/app/painel/consumidores/utils/formatters';
import { INPUT_CLASS } from '../constants';

/** Seletor de modelo homologado em estoque (define o S/N disponível). */
export function CatalogModelSelect({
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
  return (
    <div className="col-span-2 sm:col-span-1">
      <Label htmlFor={`${id}-product`}>Modelo homologado</Label>
      <select
        id={`${id}-product`}
        value={value.productId}
        required
        disabled={disabled}
        className={INPUT_CLASS}
        onChange={(event) =>
          onChange({
            ...value,
            productId: event.target.value,
            serialNumber: '',
            status:
              products.find((product) => product.id === event.target.value)?.currentPrice === null
                ? 'DESLIGADO'
                : 'LIGADO',
          })
        }
      >
        <option value="">Selecione modelo em estoque</option>
        {products.map((product) => (
          <option key={product.id} value={product.id}>
            {product.code} — {product.name} · {formatMonthlyPrice(product.currentPrice)}
          </option>
        ))}
      </select>
    </div>
  );
}
