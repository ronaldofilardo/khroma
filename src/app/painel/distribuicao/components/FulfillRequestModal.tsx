'use client';

import { useActionState, useEffect, useState } from 'react';
import { dispatchToIntegratorAction } from '@/modules/equipment/server/custody-actions';
import { Modal } from '@/design-system/primitives/modal';
import { initialCustodyActionState, type EquipmentItemDto } from '../types';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import { FulfillZeroStockAlert } from './FulfillZeroStockAlert';
import { FulfillPartialStockAlert } from './FulfillPartialStockAlert';
import { FulfillStockSelection, getFulfillSubmitLabel } from './FulfillStockSelection';
import { FulfillRequestSummary } from './FulfillRequestSummary';

type ModalProps = {
  readonly target: EquipmentRequestDto | null;
  readonly availableStock: readonly EquipmentItemDto[];
  readonly onClose: () => void;
  readonly onOpenReject?: (req: EquipmentRequestDto) => void;
  readonly onOpenRequestSuporte?: (req: EquipmentRequestDto, missingQuantity?: number) => void;
};

export function FulfillRequestModal({
  target,
  availableStock,
  onClose,
  onOpenReject,
  onOpenRequestSuporte,
}: ModalProps) {
  const [selectedSerials, setSelectedSerials] = useState<readonly string[]>([]);
  const [state, formAction, isPending] = useActionState(dispatchToIntegratorAction, initialCustodyActionState);

  useEffect(() => {
    if (state.ok) {
      onClose();
    }
  }, [state, onClose]);

  if (!target) return null;

  const matching = availableStock.filter(
    (equipment) => equipment.status === 'ESTOQUE_GESTOR' && equipment.product.id === target.product.id,
  );
  const remaining = Math.max(0, target.quantity - (target._count?.fulfillments ?? 0));

  const toggleSerial = (serial: string) => {
    setSelectedSerials((prev) =>
      prev.includes(serial) ? prev.filter((entrySerial) => entrySerial !== serial) : prev.length >= remaining ? prev : [...prev, serial],
    );
  };

  return (
    <Modal
      isOpen={Boolean(target)}
      onClose={onClose}
      confirmOnDismiss={false}
      size="lg"
      title="Atender Pedido de Remessa"
      description="Despacho físico da Seção 2 diretamente vinculado a esta solicitação."
    >
      <FulfillRequestSummary target={target} remaining={remaining} />

      {state.message && (
        <div className={`mb-4 rounded p-3 text-xs font-semibold ${state.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>
          {state.message}
        </div>
      )}

      {matching.length === 0 ? (
        <FulfillZeroStockAlert
          productName={target.product.name}
          onClose={onClose}
          onOpenReject={onOpenReject ? () => { onClose(); onOpenReject(target); } : undefined}
          onRequestSuporte={onOpenRequestSuporte ? () => { onClose(); onOpenRequestSuporte(target, remaining); } : undefined}
        />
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
          <FulfillStockSelection
            equipment={matching}
            selectedSerials={selectedSerials}
            onToggleSerial={toggleSerial}
            maxSelectable={remaining}
          />
          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--color-border-subtle)]">
            <button type="button" onClick={onClose} disabled={isPending} className="rounded border border-[var(--color-border-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-subtle)]">Cancelar</button>
            <button type="submit" disabled={isPending || selectedSerials.length === 0} className="rounded bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">
              {getFulfillSubmitLabel(isPending, selectedSerials.length, remaining)}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
