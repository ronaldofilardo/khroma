'use client';

import { useActionState, useEffect, useState } from 'react';
import { Modal } from '@/design-system/primitives/modal';
import { verifyKitAction } from '@/modules/equipment/server/kit-actions';
import { initialKitActionState } from '@/modules/equipment/domain/kit-types';
import type { EquipmentItemDto } from '../types';

type ModalProps = {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly onSuccess?: () => void;
  readonly parentEquipment: EquipmentItemDto | null;
};

export function KitReceiptVerificationModal({ isOpen, onClose, onSuccess, parentEquipment }: ModalProps) {
  const [state, formAction, isPending] = useActionState(verifyKitAction, initialKitActionState);
  const [confirmedSerials, setConfirmedSerials] = useState<readonly string[]>([]);

  const expectedComponents = parentEquipment?.bundleComponents ?? [];

  useEffect(() => {
    if (!state.ok) return;
    onSuccess?.();
    onClose();
  }, [state.ok, onSuccess, onClose]);

  const toggleSerial = (serial: string) => {
    setConfirmedSerials((prev) =>
      prev.includes(serial) ? prev.filter((itemSerial) => itemSerial !== serial) : [...prev, serial],
    );
  };

  const allConfirmed = expectedComponents.length > 0 && expectedComponents.every((comp) => confirmedSerials.includes(comp.serialNumber));

  return (
    <Modal
      isOpen={isOpen && parentEquipment !== null}
      onClose={onClose}
      confirmOnDismiss={false}
      size="lg"
      title="🔍 Conferência de Kit Plug & Play"
      description="Confira fisicamente os seriais das câmeras antes de aceitar o kit."
    >
      {parentEquipment && (
        <div className="flex flex-col gap-4 text-xs">
          {state.message && (
            <div className={`p-2.5 rounded text-xs font-semibold ${state.ok ? 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]' : 'bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]'}`}>
              {state.message}
            </div>
          )}

          <form action={formAction} className="flex flex-col gap-3.5">
            <input type="hidden" name="parentSerial" value={parentEquipment.serialNumber} />
            <input type="hidden" name="scannedSerialsJson" value={JSON.stringify(confirmedSerials)} />

            <div className="rounded-lg border border-[var(--status-info-border)] bg-[var(--status-info-surface)] p-3">
              <span className="text-[10px] font-bold text-[var(--status-info-text)] uppercase tracking-wider block">Equipamento Principal Identificado</span>
              <span className="text-sm font-mono font-bold text-[var(--color-text-primary)]">{parentEquipment.serialNumber}</span>
              <span className="text-xs text-[var(--color-text-secondary)] block">— {parentEquipment.product.name}</span>
              {parentEquipment.currentConsumerAccount && (
                <span className="mt-1 block text-xs font-semibold text-[var(--status-info-text)]">
                  👤 Cliente Atendido: {parentEquipment.currentConsumerAccount.name}
                </span>
              )}
            </div>

            <div>
              <span className="font-semibold text-[var(--color-text-primary)] block mb-1">
                Marque as câmeras recebidas ({confirmedSerials.length}/{expectedComponents.length}):
              </span>
              <div className="max-h-40 overflow-y-auto border border-[var(--color-border-subtle)] rounded p-2 flex flex-col gap-1.5 bg-[var(--color-surface-subtle)]">
                {expectedComponents.map((comp) => {
                  const isChecked = confirmedSerials.includes(comp.serialNumber);
                  return (
                    <label key={comp.id} className="flex items-center justify-between p-1.5 rounded hover:bg-[var(--color-surface)] cursor-pointer">
                      <div className="flex items-center gap-2">
                        <input type="checkbox" checked={isChecked} onChange={() => toggleSerial(comp.serialNumber)} />
                        <span className="font-mono font-bold text-xs">{comp.serialNumber}</span>
                      </div>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded ${isChecked ? 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]' : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)]'}`}>
                        {isChecked ? '✓ Conferido' : 'Pendente'}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[var(--color-border-subtle)]">
              <button type="button" onClick={onClose} className="px-3 py-1.5 rounded border border-[var(--color-border-subtle)] font-semibold">Cancelar</button>
              <button type="submit" disabled={isPending || !allConfirmed} className="px-4 py-1.5 rounded bg-[var(--accent-brand)] text-[var(--accent-brand-contrast)] font-semibold hover:bg-[var(--accent-brand-hover)] disabled:opacity-50">
                {isPending ? 'Verificando e Consignando...' : 'Concluir Conferência & Consignar'}
              </button>
            </div>
          </form>
        </div>
      )}
    </Modal>
  );
}
