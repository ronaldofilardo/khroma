'use client';

import { useActionState, useEffect, useState, type FC } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { initialFormState } from '@/lib/form-state';
import type { AccountDto, ProductOptionDto } from '@/app/painel/consumidores/dto';
import { CRM_APP_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';
import { createEquipmentKitAction } from '@/app/painel/consumidores/kit-actions';
import { KitServicesSelector } from './KitServicesSelector';
import { KitConfiguration } from './kit-configuration';
import { KitPriceSummary } from './kit-price-summary';
import { calculateKitPriceBreakdown } from './kit-pricing';
import { accountHasEligibleUse } from './account-eligible-use';
import {
  createEmptyKitEquipment,
  type KitEquipmentDraft,
} from './KitEquipmentDraft';

interface EquipmentKitFormProps {
  readonly account: AccountDto;
  readonly products: readonly ProductOptionDto[];
  readonly onCancel: () => void;
  readonly onSuccess: () => void;
}

export const EquipmentKitForm: FC<EquipmentKitFormProps> = ({
  account,
  products,
  onCancel,
  onSuccess,
}) => {
  const [state, formAction, pending] = useActionState(createEquipmentKitAction, initialFormState);
  const [name, setName] = useState('Kit de equipamentos');
  const [members, setMembers] = useState<KitEquipmentDraft[]>([createEmptyKitEquipment()]);
  const [serviceIds, setServiceIds] = useState<string[]>([]);

  useEffect(() => {
    if (state.ok) onSuccess();
  }, [state.ok, onSuccess]);

  const hasEligibleUse = accountHasEligibleUse(account);
  const crmLicensePrice =
    products.find((product) => product.code === CRM_APP_SERVICE_CODE)?.currentPrice ?? null;
  const pricing = calculateKitPriceBreakdown(
    hasEligibleUse,
    members,
    serviceIds,
    products,
    crmLicensePrice,
  );

  const updateMember = (index: number, value: KitEquipmentDraft) => {
    setMembers((current) => current.map((member, itemIndex) => itemIndex === index ? value : member));
  };

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="consumerAccountId" value={account.id} />
      <input type="hidden" name="items" value={JSON.stringify(members)} />
      <input type="hidden" name="serviceIds" value={JSON.stringify(serviceIds)} />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:items-start">
        <KitConfiguration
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
          onMemberAdd={() => setMembers((current) => [...current, createEmptyKitEquipment()])}
        />
        <KitPriceSummary pricing={pricing} hasEligibleUse={hasEligibleUse} />
      </div>

      <KitServicesSelector
        products={products}
        members={members}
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
          {pending ? 'Criando kit…' : 'Criar kit'}
        </Button>
      </div>
    </form>
  );
};
