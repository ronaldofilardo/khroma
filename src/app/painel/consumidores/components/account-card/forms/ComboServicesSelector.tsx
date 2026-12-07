'use client';

import type { FC } from 'react';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import { isCrmManagedServiceCode } from '@/modules/contracts/domain/consumer-crm';
import { formatMoney } from '@/app/painel/consumidores/utils/formatters';

interface ComboServicesSelectorProps {
  readonly products: readonly ProductOptionDto[];
  readonly selectedIds: readonly string[];
  readonly disabled: boolean;
  readonly onChange: (selectedIds: string[]) => void;
}

export const ComboServicesSelector: FC<ComboServicesSelectorProps> = ({
  products,
  selectedIds,
  disabled,
  onChange,
}) => {
  const services = products.filter(
    (product) => !product.isHardware && !isCrmManagedServiceCode(product.code),
  );

  if (services.length === 0) {
    return <p className="text-xs text-[var(--text-secondary)]">Nenhum serviço adicional disponível.</p>;
  }

  return (
    <fieldset className="flex flex-col gap-2 rounded-lg border border-[var(--border-default)] p-2.5">
      <legend className="px-1 text-sm font-semibold text-[var(--text-primary)]">
        Serviços compartilhados pela personalização
      </legend>
      <p className="text-xs text-[var(--text-secondary)]">
        Selecione cada serviço uma vez. Ele será cobrado uma vez, mesmo com vários equipamentos.
      </p>
      <div className="grid max-h-56 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
        {services.map((service) => {
          const isSelected = selectedIds.includes(service.id);
          return (
            <label
              key={service.id}
              title={service.name}
              className={`flex min-w-0 cursor-pointer items-center gap-2 rounded-md border px-2 py-1.5 text-xs transition-colors ${
                isSelected
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10'
                  : 'border-[var(--border-default)] hover:bg-[var(--surface-inset)]'
              }`}
            >
              <input
                type="checkbox"
                checked={isSelected}
                disabled={disabled}
                className="shrink-0 accent-[var(--color-primary)]"
                onChange={(event) => {
                  const nextIds = event.target.checked
                    ? [...selectedIds, service.id]
                    : selectedIds.filter((id) => id !== service.id);
                  onChange(nextIds);
                }}
              />
              <span className="min-w-0 flex-1 truncate text-[var(--text-primary)]">
                {service.name}
              </span>
              <span className="shrink-0 tabular-nums text-[var(--text-secondary)]">
                {service.currentPrice === null
                  ? 'sem preço'
                  : `${formatMoney(service.currentPrice)}/mês`}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
};
