'use client';

import { FieldError } from '@/design-system/primitives/form-feedback';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import { ServiceCheckboxList } from '../ServiceCheckboxList';

/** Seletor múltiplo de serviços Khroma para o equipamento próprio do cliente. */
export function NonKhromaServiceSelector({
  services,
  selectedIds,
  disabled,
  error,
  onChange,
}: {
  readonly services: readonly ProductOptionDto[];
  readonly selectedIds: readonly string[];
  readonly disabled: boolean;
  readonly error?: string;
  readonly onChange: (serviceIds: string[]) => void;
}) {
  return (
    <div className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-inset)] p-3 text-xs">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
        <span className="font-semibold text-[var(--text-primary)]">
          Serviços Khroma Contratados para este Equipamento (Obrigatório)
        </span>
        <span className="font-medium text-[10px] text-[var(--text-muted)]">
          {selectedIds.length} selecionado(s)
        </span>
      </div>

      <ServiceCheckboxList
        services={services}
        selectedIds={selectedIds}
        onChange={onChange}
        label="Serviços Khroma"
        disabled={disabled}
      />

      <FieldError message={error} />
    </div>
  );
}
