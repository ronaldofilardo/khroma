'use client';

import type { FC, FormEvent } from 'react';
import { useActionState } from 'react';
import { Label } from '@/design-system/typography/label';
import { Button } from '@/design-system/primitives/button';
import { FieldError, FormFeedback } from '@/design-system/primitives/form-feedback';
import { initialFormState } from '@/lib/form-state';
import { requestNonKhromaEquipmentAction } from '@/app/painel/consumidores/actions';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { NonKhromaFormData } from '@/app/painel/consumidores/types/account-card';
import { formatMoney } from '@/app/painel/consumidores/utils/formatters';
import { INPUT_CLASS } from '../constants';
import { NonKhromaEquipmentFields } from './NonKhromaEquipmentFields';

interface NonKhromaAssetFormProps {
  readonly accountId: string;
  readonly generalServices: readonly ProductOptionDto[];
  readonly onSubmit: (data: NonKhromaFormData) => void;
  readonly disabled?: boolean;
}

export const NonKhromaAssetForm: FC<NonKhromaAssetFormProps> = ({
  accountId,
  generalServices,
  onSubmit,
  disabled = false,
}) => {
  const [state, , pending] = useActionState(
    requestNonKhromaEquipmentAction,
    initialFormState,
  );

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

      <div>
        <Label htmlFor={`nonk-service-${accountId}`}>
          Serviço Khroma Contratado para este Equipamento (Obrigatório)
        </Label>
        <select
          id={`nonk-service-${accountId}`}
          name="serviceId"
          required
          disabled={disabled}
          className={INPUT_CLASS}
        >
          <option value="">Selecione o serviço da plataforma Khroma…</option>
          {generalServices.map((srv) => (
            <option key={srv.id} value={srv.id}>
              {srv.code} — {srv.name}{' '}
              {srv.currentPrice !== null ? `(${formatMoney(srv.currentPrice)}/mês)` : '(sem preço)'}
            </option>
          ))}
        </select>
        <FieldError message={state.fieldErrors?.['serviceId']?.[0]} />
      </div>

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
          onClick={() => {}}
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
