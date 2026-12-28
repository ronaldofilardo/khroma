'use client';

import { useActionState, useEffect, useRef } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { Modal } from '@/design-system/primitives/modal';
import { INPUT_CLASS } from '@/design-system/tokens/input';
import { initialFormState } from '@/lib/form-state';
import { formatMoney } from '@/app/painel/faturamento/amount-format';
import { sendComodatoBoletoAction, sendComodatoBoletoBatchAction } from './comodato-actions';
import { Label } from '@/design-system/typography/label';

export type SendComodatoTarget = {
  readonly installmentIds: readonly string[];
  readonly titleLabel: string;
  readonly summaryLines: readonly string[];
  readonly totalAmount: number;
};

type Props = { readonly target: SendComodatoTarget | null; readonly onClose: () => void; readonly onSuccess?: () => void };

const todayIsoDate = (): string => new Date().toISOString().slice(0, 10);

export function SendComodatoBoletoModal({ target, onClose, onSuccess }: Props) {
  const isBatch = (target?.installmentIds.length ?? 0) > 1;
  const action = isBatch ? sendComodatoBoletoBatchAction : sendComodatoBoletoAction;
  const [state, formAction, isPending] = useActionState(action, initialFormState);
  const submitDisabled = isPending || state.ok;
  const handledStateRef = useRef(state);
  const onSuccessRef = useRef(onSuccess);
  onSuccessRef.current = onSuccess;

  useEffect(() => {
    if (!state.ok || handledStateRef.current === state) return;
    handledStateRef.current = state;
    onSuccessRef.current?.();
    const timer = setTimeout(() => onClose(), 800);
    return () => clearTimeout(timer);
  }, [state, onClose]);

  return (
    <Modal
      isOpen={Boolean(target)}
      onClose={() => !isPending && onClose()}
      confirmOnDismiss={false}
      size="md"
      title={target ? `Enviar Boleto — ${target.titleLabel}` : 'Enviar Boleto'}
      description="Defina o vencimento e a referência do boleto de comodato."
    >
      {target && (
        <form action={formAction} className="flex flex-col gap-4">
          {isBatch
            ? <input type="hidden" name="installmentIdsJson" value={JSON.stringify(target.installmentIds)} />
            : <input type="hidden" name="installmentId" value={target.installmentIds[0] ?? ''} />}
          <div className="space-y-1 rounded border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-2.5 text-xs">
            {target.summaryLines.map((line, idx) => (
              <div key={`${line}-${idx}`} className="text-[var(--text-primary)]">{line}</div>
            ))}
            <div className="border-t border-[var(--border-subtle)] pt-1 font-mono font-semibold text-[var(--text-primary)]">
              Total selecionado: {formatMoney(target.totalAmount)} ({target.installmentIds.length} parcela(s))
            </div>
          </div>
          <div>
            <Label htmlFor="comodatoDueDate" size="xs" className="text-[var(--text-secondary)]">Vencimento do boleto</Label>
            <input id="comodatoDueDate" name="dueDate" type="date" required suppressHydrationWarning defaultValue={todayIsoDate()} className={`mt-1 ${INPUT_CLASS}`} />
          </div>
          <div>
            <Label htmlFor="comodatoRef" size="xs" className="text-[var(--text-secondary)]">Referência / Linha digitável (opcional)</Label>
            <input id="comodatoRef" name="reference" maxLength={120} placeholder="Ex.: boleto comodato #12345" className={`mt-1 ${INPUT_CLASS}`} />
          </div>
          <FormFeedback ok={state.ok} message={state.message} />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={onClose} disabled={isPending}>Cancelar</Button>
            <Button type="submit" variant="solid" disabled={submitDisabled} aria-busy={isPending}>{isPending ? 'Enviando…' : state.ok ? 'Enviado' : 'Enviar Boleto'}</Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
