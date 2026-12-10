'use client';

import { useActionState } from 'react';
import { fulfillSuporteRequestsBatchAction } from '@/modules/equipment/server/suporte-dispatch-action';
import type { BatchDispatchEntry } from '@/modules/equipment/domain/batch-dispatch-rules';
import { TransportInvoiceField } from '@/app/painel/components/TransportInvoiceField';
import { initialRequestActionState } from '@/app/painel/equipamentos/types';

export function BatchDispatchSelectionBar({
  entries,
}: {
  readonly entries: readonly BatchDispatchEntry[];
}) {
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
            state.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'
          }`}
        >
          {state.message}
        </div>
      )}
      <form action={formAction} className="flex flex-wrap items-end justify-between gap-3 rounded border border-indigo-500/30 bg-indigo-500/10 px-3 py-2.5">
        <input type="hidden" name="itemsJson" value={JSON.stringify(entries)} />
        <div className="min-w-[220px] flex-1">
          <TransportInvoiceField id="batchTransportInvoice" />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-[var(--color-text-secondary)]">
            Lote selecionado: <strong className="text-[var(--color-text-primary)]">{entries.length} pedido(s)</strong> ·{' '}
            <strong className="text-[var(--color-text-primary)]">{totalUnits} un</strong>
          </span>
          <button
            type="submit"
            disabled={isPending || entries.length === 0}
            className="rounded bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors"
          >
            {isPending
              ? 'Enviando lote...'
              : `Enviar seleção em lote (${entries.length} pedidos / ${totalUnits} un)`}
          </button>
        </div>
      </form>
    </div>
  );
}
