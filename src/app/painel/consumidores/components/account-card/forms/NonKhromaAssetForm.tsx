'use client';

import { useState } from 'react';
import type { FC, FormEvent } from 'react';
import { Label } from '@/design-system/typography/label';
import { Button } from '@/design-system/primitives/button';
import { FieldError, FormFeedback } from '@/design-system/primitives/form-feedback';
import type { FormState } from '@/lib/form-state';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { NonKhromaFormData } from '@/app/painel/consumidores/types/account-card';
import { formatMoney } from '@/app/painel/consumidores/utils/formatters';
import { ActivationPriceSummary } from './ActivationPriceSummary';
import { INPUT_CLASS } from '../constants';
import { NonKhromaEquipmentFields } from './NonKhromaEquipmentFields';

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

      <div>
        <Label htmlFor={`nonk-desc-${accountId}`}>Especificação Técnica / Observações</Label>
        <textarea
          id={`nonk-desc-${accountId}`}
          name="description"
          rows={2}
          placeholder="Ex: Totem facial com relé acionador de porta e comunicação TCP/IP"
          disabled={disabled}
          className={INPUT_CLASS}
        />
      </div>

      <FormFeedback ok={state.ok} message={state.message} />

      <div className="flex items-center justify-end gap-3 pt-2 border-t border-[var(--border-default)]">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={disabled || pending}
        >
          Cancelar
        </Button>
        <Button
          type="submit"
          disabled={disabled || pending}
          className="bg-amber-600 hover:bg-amber-700 text-white"
        >
          {pending
            ? 'Enviando ao Suporte…'
            : '📨 Enviar para Aprovação do Suporte'}
        </Button>
      </div>
    </form>
  );
};

function NonKhromaServiceSelector({
  accountId,
  services,
  selectedId,
  disabled,
  error,
  onChange,
}: {
  readonly accountId: string;
  readonly services: readonly ProductOptionDto[];
  readonly selectedId: string;
  readonly disabled: boolean;
  readonly error?: string;
  readonly onChange: (serviceId: string) => void;
}) {
  return (
    <div>
      <Label htmlFor={`nonk-service-${accountId}`}>
        Serviço Khroma Contratado para este Equipamento (Obrigatório)
      </Label>
      <select
        id={`nonk-service-${accountId}`}
        name="serviceId"
        required
        value={selectedId}
        disabled={disabled}
        className={INPUT_CLASS}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">Selecione o serviço da plataforma Khroma…</option>
        {services.map((srv) => (
          <option key={srv.id} value={srv.id}>
            {srv.code} — {srv.name}{' '}
            {srv.currentPrice !== null ? `(${formatMoney(srv.currentPrice)}/mês)` : '(sem preço)'}
          </option>
        ))}
      </select>
      <FieldError message={error} />
    </div>
  );
}

function NonKhromaPriceSummary({
  selectedService,
  crmAmount,
  hasEligibleUse,
  hasPricedService,
}: {
  readonly selectedService: ProductOptionDto | undefined;
  readonly crmAmount: number | null;
  readonly hasEligibleUse: boolean;
  readonly hasPricedService: boolean;
}) {
  return (
    <ActivationPriceSummary
      dueNow={0}
      monthly={null}
      dueLabel="Sem cobrança enquanto aguarda homologação"
      monthlyLabel="Valor após aprovação"
      rows={[
        {
          label: 'Equipamento de terceiros',
          amount: null,
          detail: 'O preço será definido pelo Suporte na homologação.',
        },
        {
          label: 'Serviço escolhido',
          amount: 0,
          detail: selectedService?.name ?? 'Selecione um serviço para ver o preço.',
        },
        {
          label: 'Licença básica CRM',
          amount: 0,
          detail: hasEligibleUse
            ? 'Já há uso ativo na conta; não será cobrada novamente.'
            : hasPricedService
              ? crmAmount === null
                ? 'Preço vigente indisponível no catálogo.'
                : `${formatMoney(crmAmount)}/mês após aprovação e ativação.`
              : 'Só será aplicada quando houver um item ativo e aprovado.',
        },
      ]}
      notice="O total final depende do preço definido pelo Suporte. Nenhum item desta solicitação será faturado antes da aprovação e ativação."
    />
  );
}
