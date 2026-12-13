'use client';

import type { ServiceCheckboxListProps } from '@/app/painel/consumidores/types/account-card-props';
import { formatMoney } from '@/app/painel/consumidores/utils/formatters';
import { FieldError } from '@/design-system/primitives/form-feedback';
import { ServiceCheckboxList } from '../ServiceCheckboxList';

type AddServicesListBoxProps = {
  readonly availableServices: ServiceCheckboxListProps['services'];
  readonly candidateCount: number;
  readonly selectedServiceIds: readonly string[];
  readonly totalNewLicenses: number;
  readonly totalMonthly: number;
  readonly hasPartialDuplicates: boolean;
  readonly pending: boolean;
  readonly fieldError?: string;
  readonly onChange: (ids: string[]) => void;
};

/** Lista selecionável de serviços com contagem real de licenças e aviso de duplicidade. */
export function AddServicesListBox({
  availableServices,
  candidateCount,
  selectedServiceIds,
  totalNewLicenses,
  totalMonthly,
  hasPartialDuplicates,
  pending,
  fieldError,
  onChange,
}: AddServicesListBoxProps) {
  return (
    <div className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-inset)] p-3 text-xs">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
        <span className="font-semibold text-[var(--text-primary)]">Serviços Disponíveis para Vincular</span>
        <span className="text-[10px] text-[var(--text-muted)]">
          {selectedServiceIds.length} tipo(s) · {totalNewLicenses} licença(s) · {formatMoney(totalMonthly)}/mês
        </span>
      </div>
      <ServiceCheckboxList
        services={availableServices}
        selectedIds={[...selectedServiceIds]}
        onChange={onChange}
        label="Serviços"
        disabled={pending}
      />
      {candidateCount > availableServices.length && (
        <p className="mt-2 text-[11px] text-[var(--text-muted)]">
          Serviços que já estão em todos os equipamentos selecionados foram ocultados.
        </p>
      )}
      {hasPartialDuplicates && (
        <p className="mt-1 text-[11px] text-[var(--status-pending-text)]">
          Equipamentos que já possuem o serviço selecionado serão ignorados automaticamente (sem duplicar cobrança).
        </p>
      )}
      <FieldError message={fieldError} />
    </div>
  );
}
