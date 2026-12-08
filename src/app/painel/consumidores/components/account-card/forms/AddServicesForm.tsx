'use client';

import { useState, type FormEvent } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FieldError, FormFeedback } from '@/design-system/primitives/form-feedback';
import type { FormState } from '@/lib/form-state';
import type { AssetDto, ProductOptionDto } from '@/app/painel/consumidores/dto';
import { formatMoney } from '@/app/painel/consumidores/utils/formatters';
import { ServiceCheckboxList } from '../ServiceCheckboxList';
import { deriveAddServicesOptions } from './add-services-derived';
import { AddServicesParentSelect } from './add-services-parent-select';

type Props = {
  readonly accountId: string;
  readonly accountItems: readonly AssetDto[];
  readonly parentEquipments: readonly AssetDto[];
  readonly products: readonly ProductOptionDto[];
  readonly generalServices: readonly ProductOptionDto[];
  readonly actionState: FormState;
  readonly actionPending: boolean;
  readonly onSubmit: (payload: {
    readonly consumerAccountId: string;
    readonly parentItemId?: string;
    readonly serviceIds: readonly string[];
  }) => void;
  readonly onCancel: () => void;
};

/** Formulário para adicionar um ou mais serviços Khroma a qualquer momento. */
export function AddServicesForm({
  accountId,
  accountItems,
  parentEquipments,
  products,
  generalServices,
  actionState: state,
  actionPending: pending,
  onSubmit,
  onCancel,
}: Props) {
  const [selectedParentId, setSelectedParentId] = useState(parentEquipments[0]?.id ?? '');
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const { hasActiveEquipment, selectedParent, candidateServices, availableServices, totalMonthly } =
    deriveAddServicesOptions({
      accountItems,
      parentEquipments,
      products,
      generalServices,
      selectedParentId,
      selectedServiceIds,
    });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit({
      consumerAccountId: accountId,
      parentItemId: selectedParentId || undefined,
      serviceIds: selectedServiceIds,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <AddServicesParentSelect
        accountId={accountId}
        parentEquipments={parentEquipments}
        selectedParentId={selectedParentId}
        selectedParent={selectedParent}
        hasActiveEquipment={hasActiveEquipment}
        disabled={pending}
        onChange={(parentId) => {
          setSelectedParentId(parentId);
          setSelectedServiceIds([]);
        }}
      />

      <div className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-inset)] p-3 text-xs">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
          <span className="font-semibold text-[var(--text-primary)]">Serviços Disponíveis para Vincular</span>
          <span className="text-[10px] text-[var(--text-muted)]">
            {selectedServiceIds.length} selecionado(s) · {formatMoney(totalMonthly)}/mês
          </span>
        </div>
        <ServiceCheckboxList
          services={availableServices}
          selectedIds={selectedServiceIds}
          onChange={setSelectedServiceIds}
          label="Serviços"
          disabled={pending}
        />
        {candidateServices.length > availableServices.length && (
          <p className="mt-2 text-[11px] text-[var(--text-muted)]">
            Serviços já vinculados a este equipamento foram ocultados para evitar duplicidade.
          </p>
        )}
        <FieldError message={state.fieldErrors?.['serviceIds']?.[0]} />
      </div>

      <FormFeedback ok={state.ok} message={state.message} />

      <div className="flex items-center justify-end gap-3 border-t border-[var(--border-default)] pt-3">
        <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>Cancelar</Button>
        <Button type="submit" disabled={pending || selectedServiceIds.length === 0}>
          {pending ? 'Vinculando…' : `Adicionar ${selectedServiceIds.length} Serviço(s)`}
        </Button>
      </div>
    </form>
  );
}
