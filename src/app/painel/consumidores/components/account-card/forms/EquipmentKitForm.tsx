'use client';

import { useEffect, useState, type FC } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import type { AccountDto, ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { ModalMarginControl } from '../hooks/useModalMarginControl';
import { useSyncComposerPreview, type ComposerPreviewData } from './composer-preview';
import { KitConfiguration } from './kit-configuration';
import { KitSharedServicesPicker } from './KitSharedServicesPicker';
import { KitFieldErrors } from './kit-form-errors';
import { buildKitPreview } from './kit-price-summary';
import { KitTargetSelector } from './KitTargetSelector';
import { extractExistingKits, getInitialKitMembers, resolveKitFormState } from './kit-existing-summary';
import { calculateKitPriceBreakdown } from './kit-pricing';
import { accountHasEligibleUse } from './account-eligible-use';
import { createEmptyKitEquipment, expandDraftUnits, type KitEquipmentDraft } from './KitEquipmentDraft';
import { useKitFormAction } from './useKitFormAction';

interface EquipmentKitFormProps {
  readonly account: AccountDto;
  readonly products: readonly ProductOptionDto[];
  readonly marginControl?: ModalMarginControl;
  readonly preferredKitId?: string | null;
  readonly onPreviewChange?: (preview: ComposerPreviewData) => void;
  readonly onCancel: () => void;
  readonly onSuccess: () => void;
}

export const EquipmentKitForm: FC<EquipmentKitFormProps> = ({
  account, products, marginControl, preferredKitId, onPreviewChange, onCancel, onSuccess,
}) => {
  const existingKits = extractExistingKits(account);
  const [targetKitId, setTargetKitId] = useState<string>(preferredKitId ?? existingKits[0]?.id ?? 'NEW');
  const [name, setName] = useState('Kit de equipamentos');
  const [members, setMembers] = useState<KitEquipmentDraft[]>(() => getInitialKitMembers(existingKits, preferredKitId));
  const [sharedServiceIds, setSharedServiceIds] = useState<string[]>([]);

  useEffect(() => {
    if (preferredKitId) setTargetKitId(preferredKitId);
  }, [preferredKitId]);

  const kitMeta = resolveKitFormState(existingKits, targetKitId, products, members.length, sharedServiceIds.length, false);
  const { state, formAction, pending } = useKitFormAction(kitMeta.isAppendMode, onSuccess);
  const submitLabel = pending ? 'Salvando…' : kitMeta.submitLabel;
  const hasEligibleUse = accountHasEligibleUse(account);
  const pricing = calculateKitPriceBreakdown(hasEligibleUse, members, sharedServiceIds, products, kitMeta.crmLicensePrice);

  useSyncComposerPreview(buildKitPreview(pricing, hasEligibleUse, pending), onPreviewChange);

  const handleTargetChange = (nextId: string) => {
    setTargetKitId(nextId);
    setMembers(nextId === 'NEW' ? [createEmptyKitEquipment()] : []);
    setSharedServiceIds([]);
  };

  const handleExpandMember = (index: number) => {
    setMembers((cur) => {
      const target = cur[index];
      if (!target || target.kind !== 'catalogRequest' || target.quantity <= 1) return cur;
      const availableSlots = 20 - (cur.length - 1);
      if (availableSlots <= 1) return cur;
      return [...cur.slice(0, index), ...expandDraftUnits(target, availableSlots), ...cur.slice(index + 1)];
    });
  };

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="consumerAccountId" value={account.id} />
      {kitMeta.targetKit && <input type="hidden" name="kitId" value={kitMeta.targetKit.id} />}
      <input type="hidden" name="items" value={JSON.stringify(members)} />
      <input type="hidden" name="serviceIds" value={JSON.stringify(sharedServiceIds)} />
      {marginControl && <input type="hidden" name="marginPercent" value={String(marginControl.marginPercent)} />}
      {marginControl && <input type="hidden" name="includeProductsInMargin" value={String(marginControl.includeProducts)} />}

      <KitTargetSelector existingKits={existingKits} targetKitId={targetKitId} disabled={pending} onChange={handleTargetChange} />
      <p className="text-[11px] text-[var(--text-secondary)]">
        Cada equipamento recebe suas próprias licenças de serviço ou use serviços compartilhados no kit. A Licença básica CRM é compartilhada 1× por conta.
      </p>

      <KitConfiguration
        accountId={account.id} name={name} showName={!kitMeta.isAppendMode} allowEmpty={kitMeta.isAppendMode}
        nameError={state.fieldErrors?.name?.[0]} members={members} products={products} pending={pending}
        onNameChange={setName}
        onMemberChange={(index, value) => setMembers((cur) => cur.map((entry, idx) => (idx === index ? value : entry)))}
        onMemberRemove={(index) => setMembers((cur) => cur.filter((_, idx) => idx !== index))}
        onMemberAdd={() => setMembers((cur) => [...cur, createEmptyKitEquipment()])}
        onMemberExpand={handleExpandMember}
      />

      <KitSharedServicesPicker
        products={products}
        members={members}
        existingHardwareIds={kitMeta.targetKit?.hardwareProductIds ?? []}
        existingServiceIds={kitMeta.targetKit?.serviceProductIds ?? []}
        selectedIds={sharedServiceIds}
        disabled={pending}
        onChange={setSharedServiceIds}
      />

      <KitFieldErrors fieldErrors={state.fieldErrors} />
      <FormFeedback ok={state.ok} message={state.message} />
      <div className="flex justify-end gap-3 border-t border-[var(--border-default)] pt-3">
        <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>Cancelar</Button>
        <Button type="submit" disabled={pending || !kitMeta.canSubmit}>{submitLabel}</Button>
      </div>
    </form>
  );
};
