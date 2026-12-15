'use client';

import { useEffect } from 'react';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { ScopedComodatoRowDto } from '@/modules/billing/server/comodato-admin-types';
import type { BatchItemDto, OptionDto, StockInventoryItemDto } from '../types';
import { BatchesListCard } from './BatchesListCard';
import { DispatchToDistributorCard } from './DispatchToDistributorCard';
import { SuporteRequestsCard } from './SuporteRequestsCard';
import type { OperationsDrawerMode } from './StockTopActionBar';

type Props = {
  readonly mode: OperationsDrawerMode;
  readonly batches: readonly BatchItemDto[];
  readonly availableStock: readonly StockInventoryItemDto[];
  readonly products: readonly OptionDto[];
  readonly distributors: readonly OptionDto[];
  readonly requests: readonly EquipmentRequestDto[];
  readonly supportTabRequests: readonly EquipmentRequestDto[];
  readonly comodatoBoletos: readonly ScopedComodatoRowDto[];
  readonly onOpenCreateBatch: () => void;
  readonly onClose: () => void;
};

export function StockOperationsDrawer({
  mode, batches, availableStock, products, distributors, requests,
  supportTabRequests, comodatoBoletos, onOpenCreateBatch, onClose,
}: Props) {
  useEffect(() => {
    if (!mode) return;
    const onKeyDown = (ev: KeyboardEvent) => { if (ev.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, onClose]);

  if (!mode) return null;

  const title = mode === 'batches'
    ? 'Lotes de Entrada & Lançamento de Seriais'
    : 'Expedição, Boletos de Comodato & Solicitações';

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" role="dialog" aria-modal="true" aria-label={title}>
      <div className="flex h-full w-full max-w-5xl flex-col bg-[var(--color-background)] shadow-xl">
        <header className="flex items-center justify-between border-b border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-5 py-4">
          <h2 className="text-base font-bold text-[var(--color-text-primary)]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar painel operacional"
            className="rounded border border-[var(--color-border-subtle)] px-3 py-1 text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
          >
            Fechar
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {mode === 'batches' ? (
            <BatchesListCard
              batches={batches}
              products={products}
              onOpenCreateModal={onOpenCreateBatch}
            />
          ) : (
            <>
              <DispatchToDistributorCard
                inventory={availableStock}
                distributors={distributors}
                requests={requests}
                comodatoBoletos={comodatoBoletos}
              />
              <SuporteRequestsCard requests={supportTabRequests} inventory={availableStock} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
