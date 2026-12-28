'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { Modal } from '@/design-system/primitives/modal';
import type { DetectedReceiptLink } from '@/modules/contracts/domain/receipt-link';
import { verifyKitAction } from '@/modules/equipment/server/kit-actions';
import { initialKitActionState } from '@/modules/equipment/domain/kit-types';
import type { EquipmentItemDto } from '../types';
import { KitReceiptSuccessStep } from './KitReceiptSuccessStep';

type ModalProps = {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly onSuccess?: () => void;
  readonly onLinksDetected?: (links: readonly DetectedReceiptLink[]) => void;
  readonly parentEquipment: EquipmentItemDto | null;
};

function resolveKitConsumer(equipment: EquipmentItemDto | null) {
  if (equipment?.currentConsumerAccount) return equipment.currentConsumerAccount;
  return equipment?.fulfillments?.[0]?.request?.consumerAccount ?? null;
}

export function KitReceiptVerificationModal({ isOpen, onClose, onSuccess, onLinksDetected, parentEquipment }: ModalProps) {
  const [state, formAction, isPending] = useActionState(verifyKitAction, initialKitActionState);
  const [confirmedSerials, setConfirmedSerials] = useState<readonly string[]>([]);
  const handledRef = useRef(state);
  const expectedComponents = parentEquipment?.bundleComponents ?? [];
  const targetConsumer = resolveKitConsumer(parentEquipment);

  useEffect(() => {
    if (!state.ok || handledRef.current === state) return;
    handledRef.current = state;
    onSuccess?.();
    if (state.links && state.links.length > 0) {
      onLinksDetected?.(state.links);
      onClose();
      return;
    }
    if (!state.nextConsumer) onClose();
  }, [state, onSuccess, onLinksDetected, onClose]);

  const toggleSerial = (serial: string) =>
    setConfirmedSerials((prev) => prev.includes(serial) ? prev.filter((sn) => sn !== serial) : [...prev, serial]);
  const allConfirmed = expectedComponents.length > 0 && expectedComponents.every((comp) => confirmedSerials.includes(comp.serialNumber));
  const toggleAll = () => setConfirmedSerials(allConfirmed ? [] : expectedComponents.map((comp) => comp.serialNumber));

  return (
    <Modal isOpen={isOpen && parentEquipment !== null} onClose={onClose} confirmOnDismiss={false} size="lg" title="Conferência de Kit Plug & Play" description="Confira fisicamente os seriais das câmeras antes de aceitar o kit.">
      {state.ok && state.nextConsumer ? (
        <KitReceiptSuccessStep message={state.message} nextConsumer={state.nextConsumer} onClose={onClose} />
      ) : parentEquipment ? (
        <div className="flex flex-col gap-4 text-xs">
          {state.message && (
            <div className="p-2.5 rounded text-xs font-semibold bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]">{state.message}</div>
          )}
          <form action={formAction} className="flex flex-col gap-3.5">
            <input type="hidden" name="parentSerial" value={parentEquipment.serialNumber} />
            <input type="hidden" name="scannedSerialsJson" value={JSON.stringify(confirmedSerials)} />
            <div className="rounded-lg border border-[var(--status-info-border)] bg-[var(--status-info-surface)] p-3">
              <span className="block text-[11px] font-semibold text-[var(--status-info-text)]">Equipamento Principal Identificado</span>
              <span className="text-sm font-mono font-bold text-[var(--color-text-primary)]">{parentEquipment.serialNumber}</span>
              <span className="text-xs text-[var(--color-text-secondary)] block">— {parentEquipment.product.name}</span>
              {targetConsumer && (
                <span className="mt-1 block text-xs font-semibold text-[var(--status-info-text)]">Cliente Atendido: {targetConsumer.name}</span>
              )}
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <span className="font-semibold text-[var(--color-text-primary)]">Marque as câmeras recebidas ({confirmedSerials.length}/{expectedComponents.length}):</span>
                <button type="button" onClick={toggleAll} className="text-[11px] font-semibold text-[var(--status-info-text)] hover:underline">
                  {allConfirmed ? 'Desmarcar todas' : `Marcar todas (${expectedComponents.length})`}
                </button>
              </div>
              <div className="max-h-40 overflow-y-auto border border-[var(--color-border-subtle)] rounded p-2 flex flex-col gap-1.5 bg-[var(--color-surface-subtle)]">
                {expectedComponents.map((comp) => {
                  const isChecked = confirmedSerials.includes(comp.serialNumber);
                  return (
                    <label key={comp.id} className="flex items-center justify-between p-1.5 rounded hover:bg-[var(--color-surface)] cursor-pointer">
                      <span className="flex items-center gap-2"><input type="checkbox" checked={isChecked} onChange={() => toggleSerial(comp.serialNumber)} /><span className="font-mono font-bold text-xs">{comp.serialNumber}</span></span>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded ${isChecked ? 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]' : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)]'}`}>{isChecked ? 'Conferido' : 'Pendente'}</span>
                    </label>
                  );
                })}
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-[var(--color-border-subtle)]">
              <button type="button" onClick={onClose} className="px-3 py-1.5 rounded border border-[var(--color-border-subtle)] font-semibold">Cancelar</button>
              <button type="submit" disabled={isPending || !allConfirmed} aria-busy={isPending} className="px-4 py-1.5 rounded bg-[var(--accent-brand)] text-[var(--accent-brand-contrast)] font-semibold hover:bg-[var(--accent-brand-hover)] disabled:opacity-50">
                {isPending ? 'Verificando e Consignando…' : 'Concluir Conferência & Consignar'}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </Modal>
  );
}
