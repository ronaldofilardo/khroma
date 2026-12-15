'use client';

import { Label } from '@/design-system/typography/label';
import type { TermPricesMap } from '@/modules/catalog/domain/contract-term-rules';

type Props = {
  readonly defaultPrices?: TermPricesMap;
  readonly values?: Readonly<Record<string, string>>;
  readonly price24Value?: string;
  readonly onPrice24Change?: (rawValue: string) => void;
};

function formatBrDecimal(amount: number | null | undefined): string {
  return amount != null ? amount.toFixed(2).replace('.', ',') : '';
}

/** Preços mensais por prazo de comodato (24, 36 e 48 meses). */
export function ProductTermPricesFields({
  defaultPrices,
  values,
  price24Value,
  onPrice24Change,
}: Props) {
  const default24 = values?.['priceAmount24'] ?? formatBrDecimal(defaultPrices?.[24]);
  const default36 = values?.['priceAmount36'] ?? formatBrDecimal(defaultPrices?.[36]);
  const default48 = values?.['priceAmount48'] ?? formatBrDecimal(defaultPrices?.[48]);
  const extraFields = [
    { id: 'price-amount-36', name: 'priceAmount36', label: 'Valor Mensal — 36 meses (R$)', defaultValue: default36, placeholder: 'Ex: 68,49' },
    { id: 'price-amount-48', name: 'priceAmount48', label: 'Valor Mensal — 48 meses (R$)', defaultValue: default48, placeholder: 'Ex: 62,55' },
  ] as const;

  return (
    <div className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-3 text-xs">
      <span className="block font-bold text-sm text-[var(--color-text-primary)] mb-1">
        Valores Mensais por Prazo de Comodato (24 / 36 / 48 meses)
      </span>
      <p className="text-[11px] text-[var(--color-text-secondary)] mb-2.5">
        Altere diretamente o valor mensal de cada parcela (24x, 36x e 48x). Ao editar os repasses abaixo, o valor de 24 meses é recalculado automaticamente.
      </p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <Label htmlFor="price-amount-24">Valor Mensal — 24 meses (R$)</Label>
          <div className="mt-1 flex items-center gap-1.5">
            <span className="font-bold text-[var(--color-text-secondary)]">R$</span>
            <input
              id="price-amount-24"
              name="priceAmount24"
              type="text"
              inputMode="decimal"
              {...(onPrice24Change
                ? { value: price24Value ?? '', onChange: (ev) => onPrice24Change(ev.target.value) }
                : { defaultValue: default24 })}
              placeholder="Ex: 75,00"
              className="w-full rounded border border-[var(--border-default)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--color-text-primary)]"
            />
          </div>
        </div>
        {extraFields.map((field) => (
          <div key={field.id}>
            <Label htmlFor={field.id}>{field.label}</Label>
            <div className="mt-1 flex items-center gap-1.5">
              <span className="font-bold text-[var(--color-text-secondary)]">R$</span>
              <input
                id={field.id}
                name={field.name}
                type="text"
                inputMode="decimal"
                defaultValue={field.defaultValue}
                placeholder={field.placeholder}
                className="w-full rounded border border-[var(--border-default)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--color-text-primary)]"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
