'use client';

import { useActionState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { initialFormState } from '@/lib/form-state';
import { updateAccountCommercialTermsAction } from '@/app/painel/consumidores/commercial-terms-action';
import type { ModalMarginControl } from '../hooks/useModalMarginControl';

type Props = {
  readonly accountId: string;
  readonly hasSavedAssets: boolean;
  readonly marginControl: ModalMarginControl;
};

/** Barra para persistir alterações de vencimento, prazo, margem e base em conta já com kits/ativos. */
export function CommercialTermsSaveBar({ accountId, hasSavedAssets, marginControl }: Props) {
  const [state, formAction, pending] = useActionState(updateAccountCommercialTermsAction, initialFormState);
  const showBar = !marginControl.isLocked && hasSavedAssets && (Boolean(marginControl.isDirty) || Boolean(state.message));
  if (!showBar) return null;

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-[var(--border-default)] border-l-2 border-l-[var(--status-pending-text)] bg-[var(--surface-card)] px-3.5 py-2.5 text-xs">
      {marginControl.isDirty && (
        <form action={formAction} className="flex flex-wrap items-center justify-between gap-2">
          <input type="hidden" name="consumerAccountId" value={accountId} />
          <input type="hidden" name="dueDay" value={String(marginControl.dueDay)} />
          <input type="hidden" name="contractTermMonths" value={String(marginControl.contractTermMonths)} />
          <input type="hidden" name="marginPercent" value={String(marginControl.marginPercent)} />
          <input type="hidden" name="includeProductsInMargin" value={String(marginControl.includeProducts)} />

          <span className="font-medium text-[var(--status-pending-text)]">
            Alterações nas condições comerciais ainda não salvas ({marginControl.contractTermMonths}x, Dia {marginControl.dueDay}, {marginControl.marginPercent.toFixed(2)}%).
          </span>
          <div className="flex items-center gap-2">
            {marginControl.onResetChanges && (
              <Button type="button" variant="outline" size="sm" disabled={pending} onClick={marginControl.onResetChanges}>
                Descartar
              </Button>
            )}
            <Button type="submit" size="sm" disabled={pending} className="bg-[var(--color-primary)] text-[var(--accent-brand-contrast)]">
              {pending ? 'Salvando…' : 'Salvar condições comerciais'}
            </Button>
          </div>
        </form>
      )}
      {state.message && (!marginControl.isDirty || !state.ok) && (
        <FormFeedback ok={state.ok} message={state.message} />
      )}
    </div>
  );
}
