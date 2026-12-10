'use client';

import { Label } from '@/design-system/typography/label';

export function ProductEquipmentPriceField({
  defaultValue,
  required = false,
}: {
  readonly defaultValue?: number | null;
  readonly required?: boolean;
}) {
  return (
    <div className="pt-2 border-t border-[var(--color-border-subtle)]">
      <Label htmlFor="equipment-price-input">
        Preço Cheio do Equipamento (Comodato R$)
      </Label>
      <div className="mt-1 flex items-center gap-2">
        <span className="font-bold text-[var(--color-text-secondary)]">R$</span>
        <input
          id="equipment-price-input"
          name="equipmentPrice"
          type="text"
          inputMode="decimal"
          required={required}
          defaultValue={defaultValue ?? ''}
          placeholder="Ex: 2400,00"
          className="w-36 rounded border border-[var(--color-border-default)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs font-bold text-[var(--color-text-primary)]"
        />
        <span className="text-[11px] text-[var(--color-text-muted)]">
          Valor cheio cobrado do Integrador no despacho, dividido pelo nº de parcelas do comodato.
        </span>
      </div>
    </div>
  );
}
