'use client';

import { useActionState, useEffect, useState, type FC } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FieldError, FormFeedback } from '@/design-system/primitives/form-feedback';
import { Label } from '@/design-system/typography/label';
import { initialFormState } from '@/lib/form-state';
import type { AccountDto, ProductOptionDto } from '@/app/painel/consumidores/dto';
import { CRM_APP_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';
import { createEquipmentComboAction } from '@/app/painel/consumidores/combo-actions';
import { ActivationPriceSummary } from './ActivationPriceSummary';
import { ComboEquipmentEditor } from './ComboEquipmentEditor';
import { ComboServicesSelector } from './ComboServicesSelector';
import { calculateComboPriceBreakdown } from './combo-pricing';
import {
  createEmptyComboEquipment,
  type ComboEquipmentDraft,
} from './ComboEquipmentDraft';
import { INPUT_CLASS } from '../constants';

interface EquipmentComboFormProps {
  readonly account: AccountDto;
  readonly products: readonly ProductOptionDto[];
  readonly onCancel: () => void;
  readonly onSuccess: () => void;
}
export const EquipmentComboForm: FC<EquipmentComboFormProps> = ({
  account,
  products,
  onCancel,
  onSuccess,
}) => {
  const [state, formAction, pending] = useActionState(createEquipmentComboAction, initialFormState);
  const [name, setName] = useState('Combo de equipamentos');
  const [members, setMembers] = useState<ComboEquipmentDraft[]>([createEmptyComboEquipment()]);
  const [serviceIds, setServiceIds] = useState<string[]>([]);

  useEffect(() => {
    if (state.ok) onSuccess();
  }, [state.ok, onSuccess]);

  const hasEligibleUse = accountHasEligibleUse(account);
  const crmLicensePrice =
    products.find((product) => product.code === CRM_APP_SERVICE_CODE)?.currentPrice ?? null;
  const pricing = calculateComboPriceBreakdown(
    hasEligibleUse,
    members,
    serviceIds,
    products,
    crmLicensePrice,
  );

  const updateMember = (index: number, value: ComboEquipmentDraft) => {
    setMembers((current) => current.map((member, itemIndex) => itemIndex === index ? value : member));
  };

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="consumerAccountId" value={account.id} />
      <input type="hidden" name="items" value={JSON.stringify(members)} />
      <input type="hidden" name="serviceIds" value={JSON.stringify(serviceIds)} />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:items-start">
        <ComboConfiguration
          accountId={account.id}
          name={name}
          nameError={state.fieldErrors?.['name']?.[0]}
          members={members}
          products={products}
          pending={pending}
          onNameChange={setName}
          onMemberChange={updateMember}
          onMemberRemove={(index) =>
            setMembers((current) => current.filter((_, itemIndex) => itemIndex !== index))
          }
          onMemberAdd={() => setMembers((current) => [...current, createEmptyComboEquipment()])}
        />
        <ComboPriceSummary pricing={pricing} hasEligibleUse={hasEligibleUse} />
      </div>

      <ComboServicesSelector
        products={products}
        selectedIds={serviceIds}
        disabled={pending}
        onChange={setServiceIds}
      />

      <FormFeedback ok={state.ok} message={state.message} />
      <div className="flex justify-end gap-3 border-t border-[var(--border-default)] pt-3">
        <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
          Cancelar
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? 'Criando combo…' : 'Criar combo'}
        </Button>
      </div>
    </form>
  );
};

interface ComboConfigurationProps {
  readonly accountId: string;
  readonly name: string;
  readonly nameError?: string;
  readonly members: readonly ComboEquipmentDraft[];
  readonly products: readonly ProductOptionDto[];
  readonly pending: boolean;
  readonly onNameChange: (name: string) => void;
  readonly onMemberChange: (index: number, value: ComboEquipmentDraft) => void;
  readonly onMemberRemove: (index: number) => void;
  readonly onMemberAdd: () => void;
}

function ComboConfiguration({
  accountId,
  name,
  nameError,
  members,
  products,
  pending,
  onNameChange,
  onMemberChange,
  onMemberRemove,
  onMemberAdd,
}: ComboConfigurationProps) {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div>
        <Label htmlFor={`combo-name-${accountId}`}>Nome do combo</Label>
        <input
          id={`combo-name-${accountId}`}
          name="name"
          required
          minLength={2}
          maxLength={160}
          value={name}
          disabled={pending}
          onChange={(event) => onNameChange(event.target.value)}
          className={INPUT_CLASS}
        />
        <FieldError message={nameError} />
      </div>

      <div className="flex flex-col gap-3">
        {members.map((member, index) => (
          <ComboEquipmentEditor
            key={index}
            id={`combo-${accountId}-${index}`}
            value={member}
            products={products}
            disabled={pending}
            removable={members.length > 1}
            onChange={(value) => onMemberChange(index, value)}
            onRemove={() => onMemberRemove(index)}
          />
        ))}
      </div>

      <Button
        type="button"
        variant="outline"
        disabled={pending || members.length >= 20}
        onClick={onMemberAdd}
      >
        + Adicionar equipamento ao combo
      </Button>

    </div>
  );
}

function ComboPriceSummary({
  pricing,
  hasEligibleUse,
}: {
  readonly pricing: ReturnType<typeof calculateComboPriceBreakdown>;
  readonly hasEligibleUse: boolean;
}) {
  const crmLineDetail = !pricing.hasChargeableUse
    ? pricing.hasPotentialUse
      ? 'Será aplicada ao ativar um item com preço vigente.'
      : 'Será aplicada quando houver um item ativo e aprovado.'
    : hasEligibleUse
      ? 'A conta já possui uso ativo; não será cobrada novamente.'
      : pricing.crmLicenseAmount === null
        ? 'Preço vigente indisponível no catálogo.'
        : 'Incluída nesta ativação.';
  const chargeNotice =
    pricing.total === null || pricing.monthlyTotal === null
      ? 'Não foi possível calcular a recorrência: a licença básica do CRM não tem preço vigente.'
      : !pricing.hasChargeableUse
    ? pricing.hasPotentialUse
      ? 'Há equipamento selecionado sem ativação. O valor mensal ao ativar aparece ao lado.'
      : 'Nenhum item faturável selecionado. A cobrança começa quando houver um item ativo, aprovado e com preço vigente.'
      : 'A primeira cobrança considera o valor integral. Depois, a recorrência é mensal.';
  const priceNotice = [
    pricing.pendingApprovalCount > 0
      ? 'Equipamentos de terceiros aguardam homologação e não entram neste valor.'
      : null,
    chargeNotice,
    'Itens sem preço vigente ficam fora do total.',
  ]
    .filter((notice): notice is string => notice !== null)
    .join(' ');

  return (
    <ActivationPriceSummary
      sticky
      dueNow={pricing.total}
      monthly={pricing.monthlyTotal}
      dueLabel="Valor estimado na ativação"
      monthlyLabel="Recorrência após ativar"
      rows={[
        {
          label: `Equipamentos (${pricing.potentialEquipmentCount} selecionados)`,
          amount: pricing.equipmentAmount,
          detail: `${pricing.chargeableEquipmentCount} ativado(s) agora; os demais entram na recorrência ao ativar.`,
        },
        {
          label: `Serviços (${pricing.chargeableServiceCount})`,
          amount: pricing.serviceAmount,
          detail: 'Cada serviço é contabilizado uma única vez no combo.',
        },
        {
          label: 'Licença básica CRM',
          amount: pricing.crmLicenseAmount,
          detail: crmLineDetail,
        },
      ]}
      notice={priceNotice}
    />
  );
}

function accountHasEligibleUse(account: AccountDto): boolean {
  return account.items.some(
    (currentAsset) =>
      currentAsset.status === 'LIGADO' &&
      currentAsset.productActive &&
      currentAsset.productCode !== 'KMS-0101' &&
      (currentAsset.parentItemId === null ||
        account.items.some(
          (parentAsset) =>
            parentAsset.id === currentAsset.parentItemId &&
            parentAsset.isHardware &&
            parentAsset.status === 'LIGADO' &&
            parentAsset.productActive,
        )),
  );
}
