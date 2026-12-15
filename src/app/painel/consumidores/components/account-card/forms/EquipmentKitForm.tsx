'use client';

import { useEffect, useRef, useState, type FC } from 'react';
import type { AccountDto, ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { ModalMarginControl } from '../hooks/useModalMarginControl';
import { useSyncComposerPreview, type ComposerPreviewData } from './composer-preview';
import { KitConfiguration } from './kit-configuration';
import { KitSharedServicesPicker } from './KitSharedServicesPicker';
import { buildKitPreview } from './kit-price-summary';
import { KitTargetSelector } from './KitTargetSelector';
import { extractExistingKits, getInitialKitMembers, resolveKitFormState } from './kit-existing-summary';
import { calculateKitPriceBreakdown } from './kit-pricing';
import { accountHasEligibleUse } from './account-eligible-use';
import { createEmptyKitEquipment, type KitEquipmentDraft } from './KitEquipmentDraft';
import { useKitFormAction } from './useKitFormAction';
import { buildKitConfirmationSummary } from './kit-confirmation-summary';
import { KitConfirmationModal } from './KitConfirmationModal';
import { expandKitDraftAt, KitFormFooter, KitHiddenInputs } from './KitFormFooter';

interface EquipmentKitFormProps {
  readonly account: AccountDto;
  readonly products: readonly ProductOptionDto[];
  readonly marginControl?: ModalMarginControl;
  readonly preferredKitId?: string | null;
  readonly onPreviewChange?: (preview: ComposerPreviewData) => void;
  readonly onCancel: () => void;
  readonly onSuccess: () => void;
}

function resolveInitialTargetKit(preferredKitId: string | null | undefined, firstKitId: string | undefined) {
  return preferredKitId ?? firstKitId ?? 'NEW';
}

export const EquipmentKitForm: FC<EquipmentKitFormProps> = ({
  account, products, marginControl, preferredKitId, onPreviewChange, onCancel, onSuccess,
}) => {
  const formRef = useRef<HTMLFormElement>(null);
  const existingKits = extractExistingKits(account);
  const [targetKitId, setTargetKitId] = useState<string>(() => resolveInitialTargetKit(preferredKitId, existingKits[0]?.id));
  const [name, setName] = useState('Kit de equipamentos');
  const [members, setMembers] = useState<KitEquipmentDraft[]>(() => getInitialKitMembers(existingKits, preferredKitId));
  const [sharedServiceIds, setSharedServiceIds] = useState<string[]>([]);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (preferredKitId) setTargetKitId(preferredKitId);
  }, [preferredKitId]);

  const kitMeta = resolveKitFormState(existingKits, targetKitId, products, members.length, sharedServiceIds.length, false);
  const { state, formAction, pending } = useKitFormAction(kitMeta.isAppendMode, () => {
    setConfirmOpen(false);
    onSuccess();
  });
  const submitLabel = pending ? 'Salvando…' : kitMeta.submitLabel;
  const hasEligibleUse = accountHasEligibleUse(account);
  const pricing = calculateKitPriceBreakdown(hasEligibleUse, members, sharedServiceIds, products, kitMeta.crmLicensePrice);
  const confirmSummary = buildKitConfirmationSummary({
    kitName: kitMeta.targetKit?.name ?? name, members, sharedServiceIds, products, pricing, marginControl,
  });

  useSyncComposerPreview(buildKitPreview(pricing, hasEligibleUse, pending), onPreviewChange);

  const handleTargetChange = (nextId: string) => {
    setTargetKitId(nextId);
    setMembers(nextId === 'NEW' ? [createEmptyKitEquipment()] : []);
    setSharedServiceIds([]);
  };

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-3">
      <KitHiddenInputs
        accountId={account.id} kitId={kitMeta.targetKit?.id}
        members={members} sharedServiceIds={sharedServiceIds} marginControl={marginControl}
      />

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
        onMemberExpand={(index) => setMembers((cur) => expandKitDraftAt(cur, index))}
      />

      <KitSharedServicesPicker
        products={products} members={members}
        existingHardwareIds={kitMeta.targetKit?.hardwareProductIds ?? []}
        existingServiceIds={kitMeta.targetKit?.serviceProductIds ?? []}
        selectedIds={sharedServiceIds} disabled={pending} onChange={setSharedServiceIds}
      />

      <KitFormFooter
        state={state} pending={pending} canSubmit={kitMeta.canSubmit}
        submitLabel={submitLabel} onCancel={onCancel} onOpenConfirm={() => setConfirmOpen(true)}
      />

      <KitConfirmationModal
        isOpen={confirmOpen} summary={confirmSummary} submitLabel={kitMeta.submitLabel}
        pending={pending} errorMessage={!state.ok ? state.message : ''}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => formRef.current?.requestSubmit()}
      />
    </form>
  );
};
