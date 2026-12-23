'use client';

import { useEffect, useRef, useState, type FC } from 'react';
import type { AccountDto, ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { ModalMarginControl } from '../hooks/useModalMarginControl';
import { useSyncComposerPreview, type ComposerPreviewData } from './composer-preview';
import { buildKitPreview } from './kit-price-summary';
import { extractExistingKits, getInitialKitMembers, resolveKitFormState } from './kit-existing-summary';
import { calculateKitPriceBreakdown } from './kit-pricing';
import { accountHasEligibleUse } from './account-eligible-use';
import { createEmptyKitEquipment, type KitEquipmentDraft } from './KitEquipmentDraft';
import { useKitFormAction } from './useKitFormAction';
import { buildKitConfirmationSummary } from './kit-confirmation-summary';
import { KitConfirmationModal } from './KitConfirmationModal';
import { expandKitDraftAt, KitFormFooter, KitHiddenInputs } from './KitFormFooter';
import { KitEditorSection } from './KitEditorSection';
import { pruneConflictingSharedServices } from './kit-unit-services';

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
  const formRef = useRef<HTMLFormElement>(null);
  const existingKits = extractExistingKits(account);
  const [targetKitId, setTargetKitId] = useState<string>(() => preferredKitId ?? existingKits[0]?.id ?? 'NEW');
  const [name, setName] = useState('Kit de equipamentos');
  const [members, setMembers] = useState<KitEquipmentDraft[]>(() => getInitialKitMembers(existingKits, preferredKitId));
  const [sharedServiceIds, setSharedServiceIds] = useState<string[]>([]);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => { if (preferredKitId) setTargetKitId(preferredKitId); }, [preferredKitId]);

  const contractTermMonths = marginControl?.contractTermMonths ?? 24;
  const kitMeta = resolveKitFormState(existingKits, targetKitId, products, members.length, sharedServiceIds.length, false, contractTermMonths);
  const { state, formAction, pending } = useKitFormAction(kitMeta.isAppendMode, () => { setConfirmOpen(false); onSuccess(); });
  const submitLabel = pending ? 'Salvando…' : kitMeta.submitLabel;
  const hasEligibleUse = accountHasEligibleUse(account);
  const pricing = calculateKitPriceBreakdown(hasEligibleUse, members, sharedServiceIds, products, kitMeta.crmLicensePrice, contractTermMonths);
  const confirmSummary = buildKitConfirmationSummary({
    kitName: kitMeta.targetKit?.name ?? name, members, sharedServiceIds, products, pricing, marginControl,
  });

  useSyncComposerPreview(buildKitPreview(pricing, hasEligibleUse, pending), onPreviewChange);

  const handleTargetChange = (nextId: string) => {
    setTargetKitId(nextId);
    setMembers(nextId === 'NEW' ? [createEmptyKitEquipment()] : []);
    setSharedServiceIds([]);
  };

  const handleMemberChange = (index: number, value: KitEquipmentDraft) => {
    const next = members.map((entry, idx) => (idx === index ? value : entry));
    setMembers(next);
    setSharedServiceIds((prev) => pruneConflictingSharedServices(next, prev));
  };

  const handleOpenConfirm = () => {
    if (formRef.current && !formRef.current.reportValidity()) return;
    setConfirmOpen(true);
  };

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-3">
      <KitHiddenInputs accountId={account.id} kitId={kitMeta.targetKit?.id} members={members} sharedServiceIds={sharedServiceIds} marginControl={marginControl} />

      <KitEditorSection
        accountId={account.id} name={name} nameError={state.fieldErrors?.name?.[0]}
        showName={!kitMeta.isAppendMode} allowEmpty={kitMeta.isAppendMode}
        members={members} products={products} pending={pending}
        existingKits={existingKits} targetKitId={targetKitId}
        existingHardwareIds={kitMeta.targetKit?.hardwareProductIds ?? []}
        existingServiceIds={kitMeta.targetKit?.serviceProductIds ?? []}
        sharedServiceIds={sharedServiceIds} onNameChange={setName}
        onMemberChange={handleMemberChange}
        onMemberRemove={(index) => setMembers((cur) => cur.filter((_, idx) => idx !== index))}
        onMemberAdd={() => setMembers((cur) => [...cur, createEmptyKitEquipment()])}
        onMemberExpand={(index) => setMembers((cur) => expandKitDraftAt(cur, index))}
        onSharedServicesChange={setSharedServiceIds} onTargetChange={handleTargetChange}
      />

      <KitFormFooter state={state} pending={pending} canSubmit={kitMeta.canSubmit}
        submitLabel={submitLabel} onCancel={onCancel} onOpenConfirm={handleOpenConfirm} />

      <KitConfirmationModal
        isOpen={confirmOpen} summary={confirmSummary} members={members} submitLabel={kitMeta.submitLabel}
        pending={pending} errorMessage={!state.ok ? state.message : ''}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => formRef.current?.requestSubmit()}
      />
    </form>
  );
};
