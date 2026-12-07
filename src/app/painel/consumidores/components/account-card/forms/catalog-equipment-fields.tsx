'use client';

import { Label } from '@/design-system/typography/label';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { ComboEquipmentDraft } from './ComboEquipmentDraft';
import type { AvailableStockOption } from './combo-stock-availability';
import { formatMonthlyPrice } from '@/app/painel/consumidores/utils/formatters';
import { CatalogModelSelect } from './catalog-model-select';
import { CatalogSerialOrQuantityField } from './catalog-serial-or-quantity-field';
import { INPUT_CLASS } from '../constants';

/** Campos do membro Khroma: modelo (estoque ou remessa), S/N ou quantidade, local e preço. */
export function CatalogEquipmentFields({
  id,
  value,
  inStockOptions,
  outOfStockProducts,
  allProducts,
  disabled,
  onChange,
}: {
  readonly id: string;
  readonly value: Extract<ComboEquipmentDraft, { kind: 'catalog' | 'catalogRequest' }>;
  readonly inStockOptions: readonly AvailableStockOption[];
  readonly outOfStockProducts: readonly ProductOptionDto[];
  readonly allProducts: readonly ProductOptionDto[];
  readonly disabled: boolean;
  readonly onChange: (value: ComboEquipmentDraft) => void;
}) {
  const selectedProduct = allProducts.find((product) => product.id === value.productId);
  const stockOption = inStockOptions.find((opt) => opt.product.id === value.productId);
  const footerText =
    selectedProduct === undefined
      ? 'Somente equipamentos homologados podem ser vinculados.'
      : value.kind === 'catalogRequest'
        ? `📦 Sem estoque local (${value.quantity} un.) — Preço: ${formatMonthlyPrice(selectedProduct.currentPrice)}/un · remessa será solicitada; ativação após recebimento.`
        : `Preço: ${formatMonthlyPrice(selectedProduct.currentPrice)} — a licença é liberada após a confirmação do pagamento.`;

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)_minmax(0,1fr)]">
      <CatalogModelSelect
        id={id}
        value={value}
        inStockOptions={inStockOptions}
        outOfStockProducts={outOfStockProducts}
        disabled={disabled}
        onChange={onChange}
      />
      <CatalogSerialOrQuantityField
        id={id}
        value={value}
        hasSelectedProduct={selectedProduct !== undefined}
        stockOption={stockOption}
        disabled={disabled}
        onChange={onChange}
      />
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
      <div className="sm:col-span-3">
        <span className="text-xs text-[var(--text-secondary)]">{footerText}</span>
      </div>
    </div>
  );
}
