'use client';

import { useActionState, useEffect, useState } from 'react';
import { fulfillSuporteRequestAction } from '@/modules/equipment/server/suporte-dispatch-action';
import { Modal } from '@/design-system/primitives/modal';
import { TransportInvoiceField } from '@/app/painel/components/TransportInvoiceField';
import { initialRequestActionState, type EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { StockInventoryItemDto } from '../stock-types';
import { FulfillSuporteSerialPicker } from './FulfillSuporteSerialPicker';
import { FulfillSuporteSummary } from './FulfillSuporteSummary';

type Props = {
  readonly target: EquipmentRequestDto | null;
  readonly inventory: readonly StockInventoryItemDto[];
  readonly onClose: () => void;
  readonly onDispatched?: () => void;
};

export function FulfillSuporteRequestModal({ target, inventory, onClose, onDispatched }: Props) {
  const [selectedSerials, setSelectedSerials] = useState<readonly string[]>([]);
  const [state, formAction, isPending] = useActionState(fulfillSuporteRequestAction, initialRequestActionState);

  useEffect(() => {
    if (state.ok) { onDispatched?.(); onClose(); }
  }, [state, onClose, onDispatched]);

  if (!target) return null;

  const remaining = Math.max(0, target.quantity - (target._count?.fulfillments ?? 0));
  const matching = inventory.filter(
    (record) =>
      record.status === 'EM_ESTOQUE' &&
      !record.parentInventoryId &&
      record.product.id === target.product.id &&
      !(record.demandAllocation?.status === 'RESERVADA' && record.demandAllocation.equipmentRequestId !== target.id),
  );

  const toggleSerial = (serial: string) => {
    setSelectedSerials((prev) => {
      if (prev.includes(serial)) return prev.filter((entry) => entry !== serial);
      return prev.length >= remaining ? prev : [...prev, serial];
    });
  };

  return (
    <Modal
      isOpen={Boolean(target)}
      onClose={onClose}
      confirmOnDismiss={false}
      size="lg"
      title="Atender Solicitação pelo Estoque Central"
      description="Informe a NF de remessa e selecione os números de série em EM_ESTOQUE para despacho."
    >
      <FulfillSuporteSummary target={target} remaining={remaining} />

      {state.message && (
        <div className={`mb-4 rounded p-3 text-xs font-semibold ${state.ok ? 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]' : 'bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]'}`}>
          {state.message}
        </div>
      )}

      {matching.length === 0 ? (
        <div className="rounded border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] p-3 text-xs text-[var(--status-pending-text)]">
          Nenhum equipamento disponível em EM_ESTOQUE para {target.product.name}. Dê entrada em um lote primeiro.
        </div>
      ) : (
        <form action={formAction} className="flex flex-col gap-4">
          <input type="hidden" name="requestId" value={target.id} />
          <input type="hidden" name="serialNumbers" value={selectedSerials.join(',')} />
          <TransportInvoiceField id={`fulfill-suporte-nf-${target.id}`} />
          <FulfillSuporteSerialPicker
            matching={matching}
            selectedSerials={selectedSerials}
            remaining={remaining}
            onToggleSerial={toggleSerial}
          />
          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--color-border-subtle)]">
            <button type="button" onClick={onClose} disabled={isPending} className="rounded border border-[var(--color-border-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text-secondary)]">Cancelar</button>
            <button type="submit" disabled={isPending || selectedSerials.length === 0} aria-busy={isPending} className="rounded bg-[var(--accent-brand)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)] disabled:opacity-50">
              {isPending ? 'Despachando…' : `Despachar ${selectedSerials.length}/${remaining} un`}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
