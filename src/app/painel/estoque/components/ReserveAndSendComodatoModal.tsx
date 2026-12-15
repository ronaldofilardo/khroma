'use client';

import { useActionState, useEffect } from 'react';
import { Button } from '@/design-system/primitives/button';
import { Modal } from '@/design-system/primitives/modal';
import { initialFormState } from '@/lib/form-state';
import { emitAndSendComodatoBoletoForRequestAction } from '@/app/painel/faturamento/comodato-actions';

type Props = {
  readonly isOpen: boolean;
  readonly requestId: string;
  readonly productLabel: string;
  readonly selectedSerials: readonly string[];
  readonly onClose: () => void;
};

const todayIsoDate = (): string => new Date().toISOString().slice(0, 10);

export function ReserveAndSendComodatoModal({
  isOpen,
  requestId,
  productLabel,
  selectedSerials,
  onClose,
}: Props) {
  const [state, formAction, isPending] = useActionState(
    emitAndSendComodatoBoletoForRequestAction,
    initialFormState,
  );

  useEffect(() => {
    if (!state.ok) return;
    const timer = setTimeout(() => onClose(), 900);
    return () => clearTimeout(timer);
  }, [state.ok, onClose]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      confirmOnDismiss={false}
      size="md"
      title="Reservar S/N e Enviar Boleto (1ª Parcela)"
      description="Emite o comodato (se ainda não existir), pré-reserva o(s) S/N(s) selecionado(s) e envia o boleto da 1ª parcela ao Integrador."
    >
      <form action={formAction} className="flex flex-col gap-4">
        <input type="hidden" name="requestId" value={requestId} />
        {selectedSerials.map((sn) => (
          <input key={sn} type="hidden" name="serialNumbers" value={sn} />
        ))}
        <div className="rounded border border-[var(--border-default)] bg-[var(--surface-inset)] p-2.5 text-xs">
          <div className="font-semibold text-[var(--text-primary)]">{productLabel}</div>
          <div className="mt-1 font-mono text-[11px] text-[var(--status-info-text)]">
            S/N(s) a reservar: {selectedSerials.length > 0 ? selectedSerials.join(', ') : 'Nenhum selecionado'}
          </div>
        </div>
        <div>
          <label htmlFor="reqComodatoDueDate" className="block text-xs font-medium text-[var(--text-secondary)]">Vencimento do boleto</label>
          <input id="reqComodatoDueDate" name="dueDate" type="date" required suppressHydrationWarning defaultValue={todayIsoDate()} className="mt-1 w-full rounded border border-[var(--border-default)] bg-[var(--surface-inset)] p-2 text-sm text-[var(--text-primary)]" />
        </div>
        <div>
          <label htmlFor="reqComodatoRef" className="block text-xs font-medium text-[var(--text-secondary)]">Referência / Linha digitável (opcional)</label>
          <input id="reqComodatoRef" name="reference" maxLength={120} placeholder="Ex.: boleto comodato #12345" className="mt-1 w-full rounded border border-[var(--border-default)] bg-[var(--surface-inset)] p-2 text-sm text-[var(--text-primary)]" />
        </div>
        {!state.ok && state.message !== '' && <div className="rounded bg-[var(--status-danger-surface)] p-2 text-xs text-[var(--status-danger-text)]">{state.message}</div>}
        {state.ok && <div className="rounded bg-[var(--status-active-surface)] p-2 text-xs text-[var(--status-active-text)]">{state.message}</div>}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose} disabled={isPending}>Cancelar</Button>
          <Button type="submit" variant="solid" disabled={isPending}>{isPending ? 'Enviando...' : 'Reservar S/N e Enviar Boleto'}</Button>
        </div>
      </form>
    </Modal>
  );
}
