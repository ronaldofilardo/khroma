'use client';

import { useState, type FormEvent } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import type { FormState } from '@/lib/form-state';
import type { AssetDto, ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { ModalMarginControl } from '../hooks/useModalMarginControl';
import { useSyncComposerPreview, type ComposerPreviewData } from './composer-preview';
import { deriveAddServicesOptions } from './add-services-derived';
import { buildAddServicesPreview } from './add-services-preview';
import { AddServicesParentSelect } from './add-services-parent-select';
import { AddServicesListBox } from './AddServicesListBox';

type AddServicesPayload = {
  readonly consumerAccountId: string;
  readonly parentItemId?: string;
  readonly parentItemIds?: readonly string[];
  readonly serviceIds: readonly string[];
  readonly marginPercent?: number;
  readonly includeProductsInMargin?: boolean;
  readonly contractTermMonths?: number;
};

type Props = {
  readonly accountId: string;
  readonly accountItems: readonly AssetDto[];
  readonly parentEquipments: readonly AssetDto[];
  readonly preferredParentId?: string | null;
  readonly products: readonly ProductOptionDto[];
  readonly generalServices: readonly ProductOptionDto[];
  readonly hasEligibleUse: boolean;
  readonly crmLicensePrice: number | null;
  readonly actionState: FormState;
  readonly actionPending: boolean;
  readonly marginControl?: ModalMarginControl;
  readonly onPreviewChange?: (preview: ComposerPreviewData) => void;
  readonly onSubmit: (payload: AddServicesPayload) => void;
  readonly onCancel: () => void;
};

/** Formulário para adicionar um ou mais serviços Khroma a um ou múltiplos equipamentos. */
export function AddServicesForm({
  accountId, accountItems, parentEquipments, preferredParentId, products, generalServices,
  hasEligibleUse, crmLicensePrice,
  actionState: state, actionPending: pending, marginControl, onPreviewChange, onSubmit, onCancel,
}: Props) {
  const initialParent = preferredParentId && parentEquipments.some((eq) => eq.id === preferredParentId)
    ? [preferredParentId]
    : parentEquipments[0] ? [parentEquipments[0].id] : [];
  const [selectedParentIds, setSelectedParentIds] = useState<string[]>(initialParent);
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const derived = deriveAddServicesOptions({
    accountItems, parentEquipments, products, generalServices, selectedParentIds, selectedServiceIds,
  });

  useSyncComposerPreview(
    buildAddServicesPreview({
      totalNewLicenses: derived.totalNewLicenses,
      totalMonthly: derived.totalMonthly,
      selectedParentsCount: derived.selectedParents.length,
      hasPricedService: derived.hasPricedService,
      hasPartialDuplicates: derived.hasPartialDuplicates,
      hasEligibleUse,
      crmLicensePrice,
      disabled: pending,
    }),
    onPreviewChange,
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit({
      consumerAccountId: accountId,
      parentItemIds: selectedParentIds.length > 0 ? selectedParentIds : undefined,
      serviceIds: selectedServiceIds,
      marginPercent: marginControl?.marginPercent,
      includeProductsInMargin: marginControl?.includeProducts,
      contractTermMonths: marginControl?.contractTermMonths,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <AddServicesParentSelect
        accountItems={accountItems} parentEquipments={parentEquipments}
        selectedParentIds={selectedParentIds} hasActiveEquipment={derived.hasActiveEquipment}
        disabled={pending} onChange={(parentIds) => { setSelectedParentIds(parentIds); setSelectedServiceIds([]); }}
      />
      <AddServicesListBox
        availableServices={derived.availableServices} candidateCount={derived.candidateServices.length}
        selectedServiceIds={selectedServiceIds} totalNewLicenses={derived.totalNewLicenses}
        totalMonthly={derived.totalMonthly} hasPartialDuplicates={derived.hasPartialDuplicates}
        pending={pending} fieldError={state.fieldErrors?.['serviceIds']?.[0]} onChange={setSelectedServiceIds}
      />
      <FormFeedback ok={state.ok} message={state.message} />
      <div className="flex items-center justify-end gap-3 border-t border-[var(--border-default)] pt-3">
        <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>Cancelar</Button>
        <Button type="submit" disabled={pending || derived.totalNewLicenses === 0}>
          {pending ? 'Vinculando…' : `Adicionar ${derived.totalNewLicenses} Licença(s)`}
        </Button>
      </div>
    </form>
  );
}
