'use client';

import { Label } from '@/design-system/typography/label';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { KitEquipmentDraft } from './KitEquipmentDraft';
import type { AvailableStockOption } from './kit-stock-availability';
import { formatMonthlyPrice } from '@/app/painel/consumidores/utils/formatters';
import { INPUT_CLASS } from '../constants';

/** Seletor de modelo homologado (em estoque consignado vs fora do estoque). */
export function CatalogModelSelect({
  id,
  value,
  inStockOptions,
  outOfStockProducts,
  disabled,
  onChange,
}: {
  readonly id: string;
  readonly value: Extract<KitEquipmentDraft, { kind: 'catalog' | 'catalogRequest' }>;
  readonly inStockOptions: readonly AvailableStockOption[];
  readonly outOfStockProducts: readonly ProductOptionDto[];
  readonly disabled: boolean;
  readonly onChange: (value: KitEquipmentDraft) => void;
}) {
  const handleModelChange = (nextProductId: string) => {
    const stockMatch = inStockOptions.find((opt) => opt.product.id === nextProductId);
    if (stockMatch) {
      const autoSerial =
        stockMatch.remainingSerials.length === 1
          ? (stockMatch.remainingSerials[0]?.serialNumber ?? '')
          : '';
      onChange({
        kind: 'catalog',
        productId: nextProductId,
        description: value.description,
        serialNumber: autoSerial,
        serviceIds: [],
      });
      return;
    }
    if (outOfStockProducts.some((prod) => prod.id === nextProductId)) {
      const nextQty = value.kind === 'catalogRequest' ? value.quantity : 1;
      onChange({
        kind: 'catalogRequest',
        productId: nextProductId,
        description: value.description,
        quantity: nextQty,
        serviceIds: [],
      });
      return;
    }
    onChange({
      kind: 'catalog',
      productId: '',
      description: value.description,
      serialNumber: '',
      serviceIds: [],
    });
  };

  return (
    <div className="col-span-2 sm:col-span-1">
      <Label htmlFor={`${id}-product`}>Modelo homologado</Label>
      <select
        id={`${id}-product`}
        value={value.productId}
        required
        disabled={disabled}
        className={INPUT_CLASS}
        onChange={(event) => handleModelChange(event.target.value)}
      >
        <option value="">Selecione modelo homologado</option>
        {inStockOptions.length > 0 && (
          <optgroup label="Em estoque consignado">
            {inStockOptions.map((opt) => (
              <option key={opt.product.id} value={opt.product.id}>
                {opt.product.code} — {opt.product.name} ({opt.remainingCount} un.) ·{' '}
                {formatMonthlyPrice(opt.product.currentPrice)}
              </option>
            ))}
          </optgroup>
        )}
        {outOfStockProducts.length > 0 && (
          <optgroup label="Fora do estoque — solicitar remessa">
            {outOfStockProducts.map((product) => (
              <option key={product.id} value={product.id}>
                {product.code} — {product.name} · {formatMonthlyPrice(product.currentPrice)}
              </option>
            ))}
          </optgroup>
        )}
      </select>
    </div>
  );
}
