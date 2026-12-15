'use client';

import { useActionState, useEffect } from 'react';
import { Button } from '@/design-system/primitives/button';
import { Modal } from '@/design-system/primitives/modal';
import { initialFormState } from '@/lib/form-state';
import { sendComodatoBoletoAction } from './comodato-actions';

export type SendComodatoTarget = {
  readonly installmentId: string;
  readonly installmentNumber: number;
  readonly totalInstallments: number;
  readonly productLabel: string;
  readonly quantity: number;
};

type Props = {
  readonly target: SendComodatoTarget | null;
  readonly onClose: () => void;
};

const todayIsoDate = (): string => new Date().toISOString().slice(0, 10);

export function SendComodatoBoletoModal({ target, onClose }: Props) {
  const [state, formAction, isPending] = useActionState(sendComodatoBoletoAction, initialFormState);

  useEffect(() => {
    if (!state.ok) return;
    const timer = setTimeout(() => onClose(), 800);
    return () => clearTimeout(timer);
  }, [state.ok, onClose]);

  return (
    <Modal
      isOpen={Boolean(target)}
      onClose={onClose}
      confirmOnDismiss={false}
      size="md"
      title={target ? `Enviar Boleto — Parcela ${target.installmentNumber}/${target.totalInstallments}` : 'Enviar Boleto'}
      description="Defina o vencimento e a referência do boleto do comodato."
    >
      {target && (
        <form action={formAction} className="flex flex-col gap-4">
          <input type="hidden" name="installmentId" value={target.installmentId} />
          <div className="text-xs font-medium text-[var(--text-primary)]">{target.productLabel} ({target.quantity} un.)</div>
          <div>
            <label htmlFor="comodatoDueDate" className="block text-xs font-medium text-[var(--text-secondary)]">Vencimento do boleto</label>
            <input id="comodatoDueDate" name="dueDate" type="date" required suppressHydrationWarning defaultValue={todayIsoDate()} className="mt-1 w-full rounded border border-[var(--border-default)] bg-[var(--surface-inset)] p-2 text-sm text-[var(--text-primary)]" />
          </div>
          <div>
            <label htmlFor="comodatoRef" className="block text-xs font-medium text-[var(--text-secondary)]">Referência / Linha digitável (opcional)</label>
            <input id="comodatoRef" name="reference" maxLength={120} placeholder="Ex.: boleto comodato #12345" className="mt-1 w-full rounded border border-[var(--border-default)] bg-[var(--surface-inset)] p-2 text-sm text-[var(--text-primary)]" />
          </div>
          {!state.ok && state.message !== '' && <div className="rounded bg-[var(--status-danger-surface)] p-2 text-xs text-[var(--status-danger-text)]">{state.message}</div>}
          {state.ok && <div className="rounded bg-[var(--status-active-surface)] p-2 text-xs text-[var(--status-active-text)]">{state.message}</div>}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={onClose} disabled={isPending}>Cancelar</Button>
            <Button type="submit" variant="solid" disabled={isPending}>{isPending ? 'Enviando...' : 'Enviar Boleto'}</Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
