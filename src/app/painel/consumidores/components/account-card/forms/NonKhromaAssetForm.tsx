'use client';

import { useState } from 'react';
import type { FC, FormEvent } from 'react';
import type { FormState } from '@/lib/form-state';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { NonKhromaFormData } from '@/app/painel/consumidores/types/account-card';
import { NonKhromaEquipmentFields } from './NonKhromaEquipmentFields';
import { NonKhromaServiceSelector } from './non-khroma-service-selector';
import { NonKhromaPriceSummary } from './non-khroma-price-summary';
import { NonKhromaNotesActions } from './non-khroma-notes-actions';

interface NonKhromaAssetFormProps {
  readonly accountId: string;
  readonly generalServices: readonly ProductOptionDto[];
  readonly hasEligibleUse: boolean;
  readonly crmLicensePrice: number | null;
  readonly actionState: FormState;
  readonly actionPending: boolean;
  readonly onSubmit: (data: NonKhromaFormData) => void;
  readonly onCancel: () => void;
  readonly disabled?: boolean;
}

export const NonKhromaAssetForm: FC<NonKhromaAssetFormProps> = ({
  accountId,
  generalServices,
  hasEligibleUse,
  crmLicensePrice,
  actionState: state,
  actionPending: pending,
  onSubmit,
  onCancel,
  disabled = false,
}) => {
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const selectedService = generalServices.find((service) => service.id === selectedServiceId);
  const servicePrice = selectedService?.currentPrice ?? null;
  const hasPricedService = servicePrice !== null;
  const crmAmount = !hasPricedService
    ? 0
    : hasEligibleUse
      ? 0
      : crmLicensePrice;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    onSubmit({
      consumerAccountId: accountId,
      name: formData.get('name') as string,
      manufacturer: formData.get('manufacturer') as string,
      suggestedCode: formData.get('suggestedCode') as string,
      serialNumber: formData.get('serialNumber') as string,
      installationLocation: formData.get('installationLocation') as string,
      serviceId: formData.get('serviceId') as string,
      description: formData.get('description') as string,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <input type="hidden" name="consumerAccountId" value={accountId} />

      <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
        <strong className="font-bold">⚠️ Equipamento de Terceiros:</strong> Não possui comodato
        Khroma. Contrata uma licença de serviço disponibilizada pelo <strong>SUPORTE Khroma</strong>.
      </div>

      <NonKhromaEquipmentFields
        accountId={accountId}
        disabled={disabled}
        fieldErrors={state.fieldErrors}
      />

      <NonKhromaServiceSelector
        accountId={accountId}
        services={generalServices}
        selectedId={selectedServiceId}
        disabled={disabled}
        error={state.fieldErrors?.['serviceId']?.[0]}
        onChange={setSelectedServiceId}
      />

      <NonKhromaPriceSummary
        selectedService={selectedService}
        crmAmount={crmAmount}
        hasEligibleUse={hasEligibleUse}
        hasPricedService={hasPricedService}
      />

      <NonKhromaNotesActions
        accountId={accountId}
        disabled={disabled}
        pending={pending}
        state={state}
        onCancel={onCancel}
      />
    </form>
  );
};
