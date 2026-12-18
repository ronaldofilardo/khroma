'use client';

import { useActionState, useEffect, useState } from 'react';
import { dispatchToIntegratorAction } from '@/modules/equipment/server/custody-actions';
import { Modal } from '@/design-system/primitives/modal';
import { initialCustodyActionState, type EquipmentItemDto } from '../types';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import { FulfillZeroStockAlert } from './FulfillZeroStockAlert';
import { FulfillPartialStockAlert } from './FulfillPartialStockAlert';
import { FulfillStockSelection } from './FulfillStockSelection';
import { FulfillRequestFooter } from './FulfillRequestFooter';
import { FulfillRequestSummary } from './FulfillRequestSummary';
import { TransportInvoiceField } from '@/app/painel/components/TransportInvoiceField';

type ModalProps = {
  readonly target: EquipmentRequestDto | null;
  readonly availableStock: readonly EquipmentItemDto[];
  readonly initialSelectedSerials?: readonly string[];
  readonly onClose: () => void;
  readonly onSuccess?: () => void;
  readonly onOpenReject?: (req: EquipmentRequestDto) => void;
  readonly onOpenRequestSuporte?: (req: EquipmentRequestDto, missingQuantity?: number) => void;
};

function renderEmptyStockBranch(
  target: EquipmentRequestDto,
  remaining: number,
  isWaitingSync: boolean,
  onClose: () => void,
  onOpenReject?: (req: EquipmentRequestDto) => void,
  onOpenRequestSuporte?: (req: EquipmentRequestDto, missingQuantity?: number) => void,
) {
  if (isWaitingSync) {
    return (
      <div className="flex flex-col gap-3 rounded border border-[var(--border-default)] border-l-2 border-l-[var(--status-info-text)] bg-[var(--surface-card)] p-4 text-xs text-[var(--text-primary)]">
        <p className="font-semibold">Sincronizando estoque recém-recebido… Aguarde um instante ou feche e reabra o despacho.</p>
        <div className="flex justify-end">
          <button type="button" onClick={onClose} className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3 py-1.5 font-semibold text-[var(--color-text-secondary)]">Fechar</button>
        </div>
      </div>
    );
  }
  return (
    <FulfillZeroStockAlert
      productName={target.product.name}
      onClose={onClose}
      onOpenReject={onOpenReject ? () => { onClose(); onOpenReject(target); } : undefined}
      onRequestSuporte={onOpenRequestSuporte ? () => { onClose(); onOpenRequestSuporte(target, remaining); } : undefined}
    />
  );
}

export function FulfillRequestModal({
  target, availableStock, initialSelectedSerials, onClose, onSuccess, onOpenReject, onOpenRequestSuporte,
}: ModalProps) {
  const remaining = target ? Math.max(0, target.quantity - (target._count?.fulfillments ?? 0)) : 0;
  const [selectedSerials, setSelectedSerials] = useState<readonly string[]>(() => (initialSelectedSerials ?? []).slice(0, remaining));
  const [state, formAction, isPending] = useActionState(dispatchToIntegratorAction, initialCustodyActionState);

  useEffect(() => {
    if (!state.ok) return;
    onSuccess?.();
    onClose();
  }, [state, onSuccess, onClose]);

  if (!target) return null;

  const matching = availableStock.filter((eq) => eq.status === 'ESTOQUE_GESTOR' && eq.product.id === target.product.id);
  const isWaitingSync = matching.length === 0 && Boolean(initialSelectedSerials?.length);
  const toggleSerial = (serial: string) => setSelectedSerials((prev) =>
    prev.includes(serial) ? prev.filter((entrySerial) => entrySerial !== serial) : prev.length >= remaining ? prev : [...prev, serial],
  );

  return (
    <Modal isOpen={Boolean(target)} onClose={onClose} confirmOnDismiss={false} size="lg" title="Atender Pedido de Remessa" description="Despacho físico do estoque local diretamente vinculado a esta solicitação.">
      <FulfillRequestSummary target={target} remaining={remaining} />
      {state.message && (
        <div className={`mb-4 rounded p-3 text-xs font-semibold ${state.ok ? 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]' : 'bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]'}`}>
          {state.message}
        </div>
      )}
      {matching.length === 0 ? (
        renderEmptyStockBranch(target, remaining, isWaitingSync, onClose, onOpenReject, onOpenRequestSuporte)
      ) : (
        <form action={formAction} className="flex flex-col gap-4">
          <FulfillPartialStockAlert
            availableCount={matching.length}
            requestedCount={remaining}
            onRequestSuporte={onOpenRequestSuporte ? () => { onClose(); onOpenRequestSuporte(target, Math.max(1, remaining - matching.length)); } : undefined}
          />
          <input type="hidden" name="integratorOrgId" value={target.requesterOrg?.id ?? ''} />
          <input type="hidden" name="requestId" value={target.id} />
          <input type="hidden" name="serialNumbers" value={selectedSerials.join(',')} />
          <TransportInvoiceField id={`fulfillTransportInvoice-${target.id}`} />
          <FulfillStockSelection equipment={matching} selectedSerials={selectedSerials} onToggleSerial={toggleSerial} maxSelectable={remaining} />
          <FulfillRequestFooter isPending={isPending} selectedCount={selectedSerials.length} remaining={remaining} onClose={onClose} />
        </form>
      )}
    </Modal>
  );
}
