'use client';

import { useRef } from 'react';
import { useModalA11y } from '@/design-system/primitives/use-modal-a11y';
import type { EquipmentItemDto } from '../types';
import { IntegratorInTransitCard } from './IntegratorInTransitCard';

type Props = {
  readonly isOpen: boolean;
  readonly inTransitItems: readonly EquipmentItemDto[];
  readonly onClose: () => void;
  readonly onReceiptConfirmed: () => void;
};

export function IntegratorReceiptDrawer({ isOpen, inTransitItems, onClose, onReceiptConfirmed }: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useModalA11y({ isOpen, containerRef: dialogRef, onEscape: onClose });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" role="dialog" aria-modal="true" aria-label="Confirmar recebimento de remessas">
      <div ref={dialogRef} tabIndex={-1} className="flex h-full w-full max-w-4xl flex-col bg-[var(--color-surface)] focus:outline-none">
        <header className="flex items-center justify-between border-b border-[var(--color-border-subtle)] px-5 py-4">
          <h2 className="text-base font-bold text-[var(--color-text-primary)]">
            Conferência e Recebimento de Remessas ({inTransitItems.length})
          </h2>
          <button
            type="button" onClick={onClose} aria-label="Fechar conferência de remessas"
            className="rounded border border-[var(--color-border-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
          >
            Fechar
          </button>
        </header>
        <div className="flex-1 overflow-y-auto p-5">
          <IntegratorInTransitCard
            equipmentList={inTransitItems}
            onReceiptConfirmed={onReceiptConfirmed}
          />
        </div>
      </div>
    </div>
  );
}
