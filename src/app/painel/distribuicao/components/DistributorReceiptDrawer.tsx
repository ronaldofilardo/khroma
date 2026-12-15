'use client';

import { useEffect } from 'react';
import type { ReopenedRequestSummary } from '@/modules/equipment/server/equipment-receipt-reopen-service';
import type { EquipmentItemDto } from '../types';
import { InTransitSection } from './InTransitSection';

type Props = {
  readonly isOpen: boolean;
  readonly inTransitStock: readonly EquipmentItemDto[];
  readonly onClose: () => void;
  readonly onReceiptConfirmed: () => void;
  readonly onDispatchReopened?: (summary: ReopenedRequestSummary) => void;
};

export function DistributorReceiptDrawer({
  isOpen, inTransitStock, onClose, onReceiptConfirmed, onDispatchReopened,
}: Props) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (ev: KeyboardEvent) => { if (ev.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" role="dialog" aria-modal="true" aria-label="Confirmar recebimento de remessas do suporte">
      <div className="flex h-full w-full max-w-4xl flex-col bg-[var(--color-surface)] shadow-xl">
        <header className="flex items-center justify-between border-b border-[var(--color-border-subtle)] px-5 py-4">
          <h2 className="text-base font-bold text-[var(--color-text-primary)]">
            Conferência e Recebimento de Cargas ({inTransitStock.length})
          </h2>
          <button
            type="button" onClick={onClose} aria-label="Fechar conferência de cargas"
            className="rounded border border-[var(--color-border-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
          >
            Fechar
          </button>
        </header>
        <div className="flex-1 overflow-y-auto p-5">
          <InTransitSection
            equipmentList={inTransitStock}
            onReceiptConfirmed={onReceiptConfirmed}
            onDispatchReopened={onDispatchReopened}
          />
        </div>
      </div>
    </div>
  );
}
