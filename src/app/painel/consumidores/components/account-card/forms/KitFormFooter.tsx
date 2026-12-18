'use client';

import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import type { FormState } from '@/lib/form-state';
import type { ModalMarginControl } from '../hooks/useModalMarginControl';
import { expandDraftUnits, type KitEquipmentDraft } from './KitEquipmentDraft';
import { serializeKitMembersForSubmit } from './kit-unit-services';
import { KitFieldErrors } from './kit-form-errors';

export function expandKitDraftAt(cur: readonly KitEquipmentDraft[], index: number): KitEquipmentDraft[] {
  const target = cur[index];
  if (!target || target.kind !== 'catalogRequest' || target.quantity <= 1) return [...cur];
  const slots = 20 - (cur.length - 1);
  return slots <= 1 ? [...cur] : [...cur.slice(0, index), ...expandDraftUnits(target, slots), ...cur.slice(index + 1)];
}

export function KitHiddenInputs({
  accountId,
  kitId,
  members,
  sharedServiceIds,
  marginControl,
}: {
  readonly accountId: string;
  readonly kitId?: string;
  readonly members: readonly KitEquipmentDraft[];
  readonly sharedServiceIds: readonly string[];
  readonly marginControl?: ModalMarginControl;
}) {
  return (
    <>
      <input type="hidden" name="consumerAccountId" value={accountId} />
      {kitId && <input type="hidden" name="kitId" value={kitId} />}
      <input type="hidden" name="items" value={JSON.stringify(serializeKitMembersForSubmit(members))} />
      <input type="hidden" name="serviceIds" value={JSON.stringify(sharedServiceIds)} />
      {marginControl && <input type="hidden" name="marginPercent" value={String(marginControl.marginPercent)} />}
      {marginControl && <input type="hidden" name="includeProductsInMargin" value={String(marginControl.includeProducts)} />}
      {marginControl && <input type="hidden" name="contractTermMonths" value={String(marginControl.contractTermMonths)} />}
    </>
  );
}

type Props = {
  readonly state: FormState;
  readonly pending: boolean;
  readonly canSubmit: boolean;
  readonly submitLabel: string;
  readonly onCancel: () => void;
  readonly onOpenConfirm: () => void;
};

/** Erros, feedback e botões de ação do formulário de kit (dispara popup de confirmação). */
export function KitFormFooter({
  state,
  pending,
  canSubmit,
  submitLabel,
  onCancel,
  onOpenConfirm,
}: Props) {
  return (
    <>
      <KitFieldErrors fieldErrors={state.fieldErrors} />
      <FormFeedback ok={state.ok} message={state.message} />
      <div className="flex justify-end gap-3 border-t border-[var(--border-default)] pt-3">
        <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
          Cancelar
        </Button>
        <Button type="button" disabled={pending || !canSubmit} onClick={onOpenConfirm}>
          {submitLabel}
        </Button>
      </div>
    </>
  );
}
