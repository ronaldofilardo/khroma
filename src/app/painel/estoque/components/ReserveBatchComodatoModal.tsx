'use client';

import { useActionState, useEffect } from 'react';
import { Button } from '@/design-system/primitives/button';
import { Modal } from '@/design-system/primitives/modal';
import { initialFormState } from '@/lib/form-state';
import { emitAndSendComodatoBoletoBatchAction } from '@/app/painel/faturamento/comodato-batch-action';

export type BatchComodatoModalEntry = {
  readonly requestId: string;
  readonly requestCode: string;
  readonly productLabel: string;
  readonly serialNumbers: readonly string[];
};

type Props = {
  readonly isOpen: boolean;
  readonly distributorId: string;
  readonly entries: readonly BatchComodatoModalEntry[];
  readonly onClose: () => void;
};

const todayIsoDate = (): string => new Date().toISOString().slice(0, 10);

export function ReserveBatchComodatoModal({ isOpen, distributorId, entries, onClose }: Props) {
  const [state, formAction, isPending] = useActionState(
    emitAndSendComodatoBoletoBatchAction,
    initialFormState,
  );

  useEffect(() => {
    if (!state.ok) return;
    const timer = setTimeout(() => onClose(), 900);
    return () => clearTimeout(timer);
  }, [state.ok, onClose]);

  const payload = entries.map((entry) => ({
    requestId: entry.requestId,
    serialNumbers: entry.serialNumbers,
  }));

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      confirmOnDismiss={false}
      size="md"
      title={`Reservar S/N e Enviar Boletos (${entries.length} pedido(s))`}
      description="Emite os comodatos, pré-reserva todos os S/Ns selecionados e envia os boletos da 1ª parcela em lote."
    >
      <form action={formAction} className="flex flex-col gap-4">
        <input type="hidden" name="entriesJson" value={JSON.stringify(payload)} />
        <div className="max-h-40 overflow-y-auto divide-y divide-[var(--border-subtle)] rounded border border-[var(--border-default)] bg-[var(--surface-inset)] p-2.5 text-xs">
          {entries.map((entry) => (
            <div key={entry.requestId} className="py-1.5 first:pt-0 last:pb-0">
              <div className="font-semibold text-[var(--text-primary)]">
                {entry.requestCode} — {entry.productLabel}
              </div>
              <div className="font-mono text-[11px] text-[var(--status-info-text)]">
                S/N(s): {entry.serialNumbers.join(', ')}
              </div>
            </div>
          ))}
        </div>
        <div>
          <label htmlFor={`batchComodatoDueDate-${distributorId}`} className="block text-xs font-medium text-[var(--text-secondary)]">
            Vencimento dos boletos
          </label>
          <input
            id={`batchComodatoDueDate-${distributorId}`}
            name="dueDate"
            type="date"
            required
            suppressHydrationWarning
            defaultValue={todayIsoDate()}
            className="mt-1 w-full rounded border border-[var(--border-default)] bg-[var(--surface-inset)] p-2 text-sm text-[var(--text-primary)]"
          />
        </div>
        <div>
          <label htmlFor={`batchComodatoRef-${distributorId}`} className="block text-xs font-medium text-[var(--text-secondary)]">
            Referência / Linha digitável (opcional)
          </label>
          <input
            id={`batchComodatoRef-${distributorId}`}
            name="reference"
            maxLength={120}
            placeholder="Ex.: remessa comodato #12345"
            className="mt-1 w-full rounded border border-[var(--border-default)] bg-[var(--surface-inset)] p-2 text-sm text-[var(--text-primary)]"
          />
        </div>
        {!state.ok && state.message !== '' && <div className="rounded bg-[var(--status-danger-surface)] p-2 text-xs text-[var(--status-danger-text)]">{state.message}</div>}
        {state.ok && <div className="rounded bg-[var(--status-active-surface)] p-2 text-xs text-[var(--status-active-text)]">{state.message}</div>}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose} disabled={isPending}>Cancelar</Button>
          <Button type="submit" variant="solid" disabled={isPending || entries.length === 0}>
            {isPending ? 'Enviando...' : `Reservar e Enviar (${entries.length})`}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
