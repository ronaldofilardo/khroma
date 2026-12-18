'use client';

import { useActionState, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Modal } from '@/design-system/primitives/modal';
import { escalateMissingRequestsAction } from '@/modules/equipment/server/equipment-escalation-action';
import type { MissingEscalationOrder } from '@/modules/equipment/domain/distributor-shortage-rules';
import { initialRequestActionState, type EquipmentRequestDto } from '@/app/painel/equipamentos/types';

export function EscalateMissingBanner({
  missingOrders,
  totalMissingUnits,
}: {
  readonly missingOrders: readonly MissingEscalationOrder<EquipmentRequestDto>[];
  readonly totalMissingUnits: number;
}) {
  const router = useRouter();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [state, formAction, isPending] = useActionState(escalateMissingRequestsAction, initialRequestActionState);

  useEffect(() => {
    if (state.ok) {
      setIsConfirmOpen(false);
      router.refresh();
    } else if (state.message) {
      router.refresh();
    }
  }, [state, router]);

  if (missingOrders.length === 0 && !state.message) return null;

  const entriesPayload = missingOrders.map((order) => ({
    originRequestId: order.request.id,
    quantity: order.missingQuantity,
  }));

  return (
    <div className="mb-4 flex flex-col gap-2">
      {state.message && state.ok && (
        <div className="rounded p-3 text-xs font-semibold bg-[var(--status-active-surface)] text-[var(--status-active-text)]">
          {state.message}
        </div>
      )}

      {missingOrders.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-md border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] p-3 text-xs">
          <div>
            <p className="font-bold text-[var(--status-pending-text)]">
              Falta em estoque local: {totalMissingUnits} unidade(s) em {missingOrders.length} pedido(s)
            </p>
            <p className="text-[11px] text-[var(--color-text-secondary)]">
              Encaminhe tudo ao Suporte Central de uma vez. Os pedidos reabrem automaticamente após o recebimento físico confirmado pelo Gestor.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsConfirmOpen(true)}
            className="shrink-0 rounded bg-[var(--status-pending-text)] px-3.5 py-2 text-xs font-semibold text-[var(--text-inverse)] hover:bg-[var(--status-pending-text)] transition-colors"
          >
            Enviar tudo que falta ao Suporte ({totalMissingUnits} un)
          </button>
        </div>
      )}

      <Modal
        isOpen={isConfirmOpen}
        onClose={() => !isPending && setIsConfirmOpen(false)}
        confirmOnDismiss={false}
        size="md"
        title="Enviar faltantes ao Suporte Central"
        description={`Serão encaminhados ${missingOrders.length} pedido(s) (${totalMissingUnits} un) para despacho pelo Suporte Central.`}
      >
        <div className="max-h-52 overflow-y-auto divide-y divide-[var(--color-border-subtle)] rounded border border-[var(--color-border-subtle)] mb-4 px-3">
          {missingOrders.map((order) => (
            <div key={order.request.id} className="py-2 flex items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-semibold text-[var(--color-text-primary)]">{order.request.product.code} — {order.request.product.name}</p>
                <p className="text-[11px] text-[var(--color-text-secondary)]">{order.request.requesterOrg?.name ?? 'Integrador'}</p>
              </div>
              <span className="font-mono font-bold text-[var(--status-pending-text)]">{order.missingQuantity} un</span>
            </div>
          ))}
        </div>

        {state.message && !state.ok && (
          <div className="mb-3 rounded bg-[var(--status-danger-surface)] p-2.5 text-xs font-semibold text-[var(--status-danger-text)]">
            {state.message}
          </div>
        )}

        <form action={formAction} className="flex justify-end gap-2">
          <input type="hidden" name="entriesJson" value={JSON.stringify(entriesPayload)} />
          <button type="button" onClick={() => setIsConfirmOpen(false)} disabled={isPending} className="rounded border border-[var(--color-border-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text-secondary)]">
            Cancelar
          </button>
          <button type="submit" disabled={isPending} className="rounded bg-[var(--status-pending-text)] px-4 py-1.5 text-xs font-semibold text-[var(--text-inverse)] hover:bg-[var(--status-pending-text)] disabled:opacity-50">
            {isPending ? 'Enviando...' : `Confirmar envio (${totalMissingUnits} un)`}
          </button>
        </form>
      </Modal>
    </div>
  );
}
