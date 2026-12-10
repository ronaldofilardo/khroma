'use client';

import { ProductEquipmentPriceField } from './ProductEquipmentPriceField';

export function ProductCreateComodatoFields({
  isHardware,
  hasComodato,
  onComodatoChange,
  allowedMonths,
  onToggleMonth,
  defaultEquipmentPrice,
}: {
  readonly isHardware: boolean;
  readonly hasComodato: boolean;
  readonly onComodatoChange: (checked: boolean) => void;
  readonly allowedMonths: readonly number[];
  readonly onToggleMonth: (months: number) => void;
  readonly defaultEquipmentPrice?: number | null;
}) {
  const options = [24, 36, 48];

  return (
    <div className="rounded border border-[var(--color-border-subtle)] p-3 bg-[var(--color-surface-subtle)] flex flex-col gap-2.5 text-xs">
      <span className="font-bold text-sm text-[var(--color-text-primary)]">
        Modelo Operacional & Comodato
      </span>
      <div className="flex flex-wrap items-center gap-4">
        <label className={`flex items-center gap-2 ${isHardware ? 'cursor-pointer' : 'cursor-not-allowed opacity-40'} select-none`}>
          <input
            type="checkbox"
            name="hasComodato"
            value="true"
            disabled={!isHardware}
            checked={hasComodato}
            onChange={(event) => onComodatoChange(event.target.checked)}
            className="h-4 w-4 rounded border-[var(--color-border-strong)] text-[var(--color-primary)] focus:ring-[var(--color-primary)]"
          />
          <span className="font-semibold text-xs text-[var(--color-text-primary)]">
            Disponível para Comodato
          </span>
        </label>
      </div>

      {isHardware && hasComodato && (
        <div className="flex flex-col gap-2 pt-1 border-t border-[var(--color-border-subtle)]">
          <span className="font-medium text-xs text-[var(--color-text-secondary)]">
            Selecione as opções de prazo que o Integrador poderá escolher:
          </span>
          <div className="flex flex-wrap items-center gap-3">
            {options.map((months) => {
              const checked = allowedMonths.includes(months);
              return (
                <label
                  key={months}
                  className={`flex items-center gap-2 rounded px-3 py-1.5 border cursor-pointer select-none transition-colors ${
                    checked
                      ? 'border-[var(--color-primary)] bg-[var(--color-surface)] text-[var(--color-text-primary)] font-bold shadow-xs'
                      : 'border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface)]'
                  }`}
                >
                  <input
                    type="checkbox"
                    name="allowedComodatoMonths"
                    value={months}
                    checked={checked}
                    onChange={() => onToggleMonth(months)}
                    className="h-3.5 w-3.5 rounded border-[var(--color-border-strong)] text-[var(--color-primary)]"
                  />
                  <span>{months} meses</span>
                </label>
              );
            })}
            <input
              type="hidden"
              name="comodatoMonths"
              value={allowedMonths.length > 0 ? allowedMonths[0] : 24}
            />
          </div>
          <ProductEquipmentPriceField defaultValue={defaultEquipmentPrice} required />
        </div>
      )}
    </div>
  );
}
