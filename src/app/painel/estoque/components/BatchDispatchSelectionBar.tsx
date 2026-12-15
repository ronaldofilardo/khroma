'use client';

import { useActionState, useState } from 'react';
import { fulfillSuporteRequestsBatchAction } from '@/modules/equipment/server/suporte-dispatch-action';
import type { BatchDispatchEntry } from '@/modules/equipment/domain/batch-dispatch-rules';
import { TransportInvoiceField } from '@/app/painel/components/TransportInvoiceField';
import { initialRequestActionState } from '@/app/painel/equipamentos/types';
import {
  ReserveBatchComodatoModal,
  type BatchComodatoModalEntry,
} from './ReserveBatchComodatoModal';

export function BatchDispatchSelectionBar({
  distributorId,
  entries,
  boletoEntries = [],
}: {
  readonly distributorId: string;
  readonly entries: readonly BatchDispatchEntry[];
  readonly boletoEntries?: readonly BatchComodatoModalEntry[];
}) {
  const [boletoModalOpen, setBoletoModalOpen] = useState(false);
  const [state, formAction, isPending] = useActionState(
    fulfillSuporteRequestsBatchAction,
    initialRequestActionState,
  );
  const totalUnits = entries.reduce((sum, entry) => sum + entry.serialNumbers.length, 0);

  return (
    <div className="flex flex-col gap-2">
      {state.message && (
        <div
          className={`rounded p-2.5 text-xs font-semibold ${
            state.ok ? 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]' : 'bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]'
          }`}
        >
          {state.message}
        </div>
      )}
      <form action={formAction} className="flex flex-wrap items-end justify-between gap-3 rounded border border-[var(--status-info-border)] bg-[var(--status-info-surface)] px-3 py-2.5">
        <input type="hidden" name="itemsJson" value={JSON.stringify(entries)} />
        <div className="min-w-[220px] flex-1">
          <TransportInvoiceField id={`batchTransportInvoice-${distributorId}`} />
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-xs text-[var(--color-text-secondary)]">
            Lote selecionado: <strong className="text-[var(--color-text-primary)]">{entries.length} pedido(s)</strong> ·{' '}
            <strong className="text-[var(--color-text-primary)]">{totalUnits} un</strong>
          </span>
          {boletoEntries.length > 0 && (
            <button
              type="button"
              disabled={isPending}
              onClick={() => setBoletoModalOpen(true)}
              className="rounded border border-[var(--status-info-border)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--status-info-text)] hover:opacity-90 disabled:opacity-50 transition-colors"
            >
              Reservar S/N e Enviar Boleto ({boletoEntries.length})
            </button>
          )}
          <button
            type="submit"
            disabled={isPending || entries.length === 0}
            className="rounded bg-[var(--accent-brand)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)] disabled:opacity-50 transition-colors"
          >
            {isPending
              ? 'Enviando lote...'
              : `Enviar seleção em lote (${entries.length} pedidos / ${totalUnits} un)`}
          </button>
        </div>
      </form>
      {boletoModalOpen && (
        <ReserveBatchComodatoModal
          isOpen={boletoModalOpen}
          distributorId={distributorId}
          entries={boletoEntries}
          onClose={() => setBoletoModalOpen(false)}
        />
      )}
    </div>
  );
}
