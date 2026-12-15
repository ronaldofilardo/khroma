'use client';

import { useActionState, useEffect, useState } from 'react';
import { confirmReceiptAction } from '@/modules/equipment/server/custody-actions';
import { initialCustodyActionState, type EquipmentItemDto } from '../types';
import { ConfirmBatchReceiptModal } from './ConfirmBatchReceiptModal';
import { InTransitBatchCard } from './InTransitBatchCard';

type SelectedBatchState = { readonly code: string; readonly records: EquipmentItemDto[] } | null;

export function InTransitSection({
  equipmentList,
  onReceiptConfirmed,
}: {
  readonly equipmentList: readonly EquipmentItemDto[];
  readonly onReceiptConfirmed?: () => void;
}) {
  const inTransit = equipmentList.filter((equipment) => equipment.status === 'EM_TRANSITO_GESTOR');
  const [state, formAction, isPending] = useActionState(confirmReceiptAction, initialCustodyActionState);
  const [selectedBatch, setSelectedBatch] = useState<SelectedBatchState>(null);

  useEffect(() => {
    if (!state.ok) return;
    setSelectedBatch(null);
    onReceiptConfirmed?.();
  }, [state, onReceiptConfirmed]);

  const batches = inTransit.reduce((acc, equipment) => {
    const invoiceNumber = equipment.movements?.[0]?.dispatchDocument?.documentNumber?.trim();
    const code = invoiceNumber ? `NF ${invoiceNumber}` : (equipment.batch?.code ?? 'Sem Lote Vinculado');
    if (!acc[code]) acc[code] = [];
    acc[code].push(equipment);
    return acc;
  }, {} as Record<string, EquipmentItemDto[]>);

  return (
    <section className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-overlay)] p-6 shadow-sm">
      <div className="mb-4">
        <h2 className="text-base font-bold text-[var(--text-primary)]">1. Cargas em Trânsito (Remessas do Suporte Khroma)</h2>
        <p className="text-xs text-[var(--text-secondary)]">Equipamentos despachados pela Khroma aguardando conferência física e confirmação para entrada no seu estoque.</p>
      </div>

      {state.message && (
        <div className={`mb-4 rounded p-3 text-xs font-semibold ${state.ok ? 'border border-[var(--status-active-border)] bg-[var(--status-active-surface)] text-[var(--status-active-text)]' : 'border border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]'}`}>
          {state.message}
        </div>
      )}

      {inTransit.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[var(--border-subtle)] p-6 text-center text-xs text-[var(--text-muted)]">
          Nenhuma remessa em trânsito no momento. Todo o estoque despachado já foi recebido.
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {Object.entries(batches).map(([batchCode, batchEquipments]) => (
            <InTransitBatchCard
              key={batchCode}
              batchCode={batchCode}
              batchEquipments={batchEquipments}
              isPending={isPending}
              formAction={formAction}
              onSelectBatch={(code, records) => setSelectedBatch({ code, records })}
            />
          ))}
        </div>
      )}

      {selectedBatch && (
        <ConfirmBatchReceiptModal
          isOpen={Boolean(selectedBatch)}
          onClose={() => setSelectedBatch(null)}
          batchCode={selectedBatch.code}
          equipmentRecords={selectedBatch.records}
          stage="GESTOR"
          isPending={isPending}
          formAction={formAction}
          errorMessage={!state.ok ? state.message : null}
        />
      )}
    </section>
  );
}
