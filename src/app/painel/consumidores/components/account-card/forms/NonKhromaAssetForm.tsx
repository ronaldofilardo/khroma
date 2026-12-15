'use client';

import { useState, type FC, type FormEvent } from 'react';
import type { FormState } from '@/lib/form-state';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { NonKhromaFormData } from '@/app/painel/consumidores/types/account-card';
import type { ModalMarginControl } from '../hooks/useModalMarginControl';
import { useSyncComposerPreview, type ComposerPreviewData } from './composer-preview';
import { NonKhromaEquipmentFields } from './NonKhromaEquipmentFields';
import { NonKhromaServiceSelector } from './non-khroma-service-selector';
import { buildNonKhromaPreview } from './non-khroma-price-summary';
import { NonKhromaNotesActions } from './non-khroma-notes-actions';

interface NonKhromaAssetFormProps {
  readonly accountId: string;
  readonly generalServices: readonly ProductOptionDto[];
  readonly hasEligibleUse: boolean;
  readonly crmLicensePrice: number | null;
  readonly actionState: FormState;
  readonly actionPending: boolean;
  readonly marginControl?: ModalMarginControl;
  readonly onPreviewChange?: (preview: ComposerPreviewData) => void;
  readonly onSubmit: (data: NonKhromaFormData) => void;
  readonly onCancel: () => void;
  readonly disabled?: boolean;
}

export const NonKhromaAssetForm: FC<NonKhromaAssetFormProps> = ({
  accountId, generalServices, hasEligibleUse, crmLicensePrice,
  actionState: state, actionPending: pending, marginControl, onPreviewChange, onSubmit, onCancel, disabled = false,
}) => {
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [technicalConfirmed, setTechnicalConfirmed] = useState(false);
  const selectedServices = generalServices.filter((service) => selectedServiceIds.includes(service.id));
  const hasPricedService = selectedServices.some((service) => service.currentPrice !== null);
  const crmAmount = !hasPricedService || hasEligibleUse ? 0 : crmLicensePrice;

  useSyncComposerPreview(
    buildNonKhromaPreview(selectedServices, crmAmount, hasEligibleUse, hasPricedService, disabled || pending),
    onPreviewChange,
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    onSubmit({
      consumerAccountId: accountId,
      name: formData.get('name') as string,
      manufacturer: formData.get('manufacturer') as string,
      serialNumber: formData.get('serialNumber') as string,
      installationLocation: formData.get('installationLocation') as string,
      serviceIds: selectedServiceIds,
      technicalRequirementConfirmed: technicalConfirmed,
      marginPercent: marginControl?.marginPercent,
      includeProductsInMargin: marginControl?.includeProducts,
      contractTermMonths: marginControl?.contractTermMonths,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <input type="hidden" name="consumerAccountId" value={accountId} />
      <div className="rounded-lg border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] p-3 text-xs text-[var(--status-pending-text)]">
        <strong className="font-bold">Equipamento de Terceiros (Sem Comodato):</strong> O cliente já
        possui o equipamento e contrata os serviços Khroma desejados, sem necessidade de aprovação.
      </div>
      <NonKhromaEquipmentFields accountId={accountId} disabled={disabled} fieldErrors={state.fieldErrors} />
      <NonKhromaServiceSelector
        services={generalServices} selectedIds={selectedServiceIds} disabled={disabled}
        error={state.fieldErrors?.['serviceIds']?.[0]} onChange={setSelectedServiceIds}
      />
      <NonKhromaNotesActions
        disabled={disabled} pending={pending} technicalConfirmed={technicalConfirmed}
        onTechnicalConfirmedChange={setTechnicalConfirmed}
        technicalError={state.fieldErrors?.['technicalRequirementConfirmed']?.[0]}
        state={state} onCancel={onCancel}
      />
    </form>
  );
};
