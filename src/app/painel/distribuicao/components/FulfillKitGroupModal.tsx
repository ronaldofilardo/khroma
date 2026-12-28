'use client';

import { useActionState, useEffect, useState } from 'react';
import { Modal } from '@/design-system/primitives/modal';
import { TransportInvoiceField } from '@/app/painel/components/TransportInvoiceField';
import type { EquipmentRequestGroup } from '@/modules/equipment/domain/request-grouping-rules';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import { dispatchKitGroupFromGestorAction } from '@/modules/equipment/server/gestor-batch-dispatch-action';
import { initialCustodyActionState, type EquipmentItemDto } from '../types';
import { KitGroupRequestPickerRow } from './KitGroupRequestPickerRow';

type Props = {
  readonly group: EquipmentRequestGroup<EquipmentRequestDto> | null;
  readonly availableStock: readonly EquipmentItemDto[];
  readonly onClose: () => void;
  readonly onSuccess?: () => void;
};

export function FulfillKitGroupModal({ group, availableStock, onClose, onSuccess }: Props) {
  const [serialsByRequest, setSerialsByRequest] = useState<Record<string, readonly string[]>>({});
  const [state, formAction, isPending] = useActionState(dispatchKitGroupFromGestorAction, initialCustodyActionState);

  useEffect(() => {
    if (!state.ok) return;
    onSuccess?.();
    onClose();
  }, [state.ok, onSuccess, onClose]);

  if (!group) return null;

  const pendingRequests = group.requests.filter(
    (req) => req.status === 'PENDENTE' && !req.isKit && Math.max(0, req.quantity - (req._count?.fulfillments ?? 0)) > 0,
  );
  const first = pendingRequests[0] ?? group.requests[0];
  const entries = pendingRequests
    .map((req) => ({ requestId: req.id, serialNumbers: serialsByRequest[req.id] ?? [] }))
    .filter((entry) => entry.serialNumbers.length > 0);
  const totalSelected = entries.reduce((sum, entry) => sum + entry.serialNumbers.length, 0);

  const toggleSerial = (req: EquipmentRequestDto, serial: string) => {
    const remaining = Math.max(0, req.quantity - (req._count?.fulfillments ?? 0));
    setSerialsByRequest((prev) => {
      const current = prev[req.id] ?? [];
      const next = current.includes(serial)
        ? current.filter((entry) => entry !== serial)
        : current.length >= remaining ? current : [...current, serial];
      return { ...prev, [req.id]: next };
    });
  };

  return (
    <Modal isOpen={true} onClose={onClose} confirmOnDismiss={false} size="lg" title={`Atender ${group.title}`} description="Despacho agrupado em uma única NF de remessa para os itens disponíveis do kit.">
      {state.message && (
        <div className={`mb-3 rounded p-2.5 text-xs font-semibold ${state.ok ? 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]' : 'bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]'}`}>
          {state.message}
        </div>
      )}
      <form action={formAction} className="flex flex-col gap-3">
        <input type="hidden" name="integratorOrgId" value={first?.requesterOrg?.id ?? ''} />
        <input type="hidden" name="entriesJson" value={JSON.stringify(entries)} />
        <TransportInvoiceField id={`fulfill-kit-group-nf-${group.groupKey}`} />
        <div className="max-h-72 overflow-y-auto space-y-2.5">
          {pendingRequests.map((req) => {
            const currentSelected = serialsByRequest[req.id] ?? [];
            const usedElsewhere = new Set(Object.entries(serialsByRequest).filter(([id]) => id !== req.id).flatMap(([, list]) => list));
            const matching = availableStock.filter((stock) => stock.status === 'ESTOQUE_GESTOR' && stock.product.id === req.product.id && !usedElsewhere.has(stock.serialNumber));
            return <KitGroupRequestPickerRow key={req.id} requestRecord={req} matchingStock={matching} selectedSerials={currentSelected} onToggleSerial={(serial) => toggleSerial(req, serial)} />;
          })}
        </div>
        <div className="flex justify-end gap-2 border-t border-[var(--color-border-subtle)] pt-3">
          <button type="button" onClick={onClose} disabled={isPending} className="rounded border border-[var(--color-border-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text-secondary)]">Cancelar</button>
          <button type="submit" disabled={isPending || totalSelected === 0} aria-busy={isPending} className="rounded bg-[var(--accent-brand)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)] disabled:opacity-50">
            {isPending ? 'Despachando…' : `Despachar ${totalSelected} equipamento(s)`}
          </button>
        </div>
      </form>
    </Modal>
  );
}
