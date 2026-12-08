'use client';

import { useActionState, useEffect, useState } from 'react';
import { confirmReceiptAction } from '@/modules/equipment/server/custody-actions';
import { initialCustodyActionState, type EquipmentItemDto } from '../types';
import { ConfirmBatchReceiptModal } from '@/app/painel/distribuicao/components/ConfirmBatchReceiptModal';
import { KitReceiptVerificationModal } from './KitReceiptVerificationModal';
import { ReceiptLinksConfirm } from './ReceiptLinksConfirm';
import { InTransitEquipmentRow } from './InTransitEquipmentRow';

type SelectedBatchState = { readonly code: string; readonly records: EquipmentItemDto[] } | null;

export function IntegratorInTransitCard({ equipmentList }: { readonly equipmentList: readonly EquipmentItemDto[] }) {
  const inTransit = equipmentList.filter((equipment) => equipment.status === 'EM_TRANSITO_INTEGRADOR');
  const [state, formAction, isPending] = useActionState(confirmReceiptAction, initialCustodyActionState);
  const [selectedBatch, setSelectedBatch] = useState<SelectedBatchState>(null);
  const [selectedKit, setSelectedKit] = useState<EquipmentItemDto | null>(null);

  useEffect(() => {
    if (!state.ok) return;
    setSelectedBatch(null);
    setSelectedKit(null);
  }, [state.ok]);

  const batches = inTransit.reduce((acc, equipment) => {
    const code = equipment.batch?.code ?? 'Sem Lote';
    if (!acc[code]) acc[code] = [];
    acc[code].push(equipment);
    return acc;
  }, {} as Record<string, EquipmentItemDto[]>);

  return (
    <section className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6 shadow-sm">
      <div className="mb-4">
        <h2 className="text-base font-bold text-[var(--color-text-primary)]">1. Remessas em Trânsito (Enviadas pelo Distribuidor)</h2>
        <p className="text-xs text-[var(--color-text-secondary)]">Equipamentos e kits despachados pelo seu Gestor Distribuidor. Confira os seriais antes de confirmar a entrada.</p>
      </div>

      {state.message && (
        <div className={`mb-4 rounded p-3 text-xs font-semibold ${state.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>
          {state.message}
        </div>
      )}

      {inTransit.length === 0 ? (
        <div className="rounded border border-dashed border-[var(--color-border-subtle)] p-6 text-center text-xs text-[var(--color-text-muted)]">
          Nenhuma remessa em trânsito no momento. Todos os equipamentos despachados já estão em seu estoque consignado.
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {Object.entries(batches).map(([batchCode, batchEquipments]) => {
            const standaloneRecords = batchEquipments.filter((equipment) => !equipment.bundleComponents?.length);
            return (
              <div key={batchCode} className="border border-[var(--color-border-subtle)] rounded-lg p-4 bg-[var(--surface-subtle)]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3 mb-3">
                  <div>
                    <span className="text-xs font-bold text-[var(--text-primary)]">Remessa / Lote: </span>
                    <span className="font-mono font-bold text-xs text-indigo-400">{batchCode}</span>
                    <span className="text-xs text-[var(--text-secondary)] ml-2">({batchEquipments.length} itens aguardando)</span>
                  </div>
                  {standaloneRecords.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedBatch({ code: batchCode, records: standaloneRecords })}
                      className="rounded bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors self-start sm:self-auto"
                    >
                      📦 Conferir e Receber Lote ({standaloneRecords.length})
                    </button>
                  )}
                </div>
                <div className="divide-y divide-[var(--border-subtle)]">
                  {batchEquipments.map((equipment) => (
                    <InTransitEquipmentRow
                      key={equipment.id}
                      equipment={equipment}
                      onOpenKitModal={setSelectedKit}
                      formAction={formAction}
                      isPending={isPending}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedBatch && (
        <ConfirmBatchReceiptModal
          isOpen={Boolean(selectedBatch)}
          onClose={() => setSelectedBatch(null)}
          batchCode={selectedBatch.code}
          equipmentRecords={selectedBatch.records}
          stage="INTEGRADOR"
          isPending={isPending}
          formAction={formAction}
        />
      )}

      {selectedKit && (
        <KitReceiptVerificationModal
          isOpen={Boolean(selectedKit)}
          onClose={() => setSelectedKit(null)}
          parentEquipment={selectedKit}
        />
      )}

      <ReceiptLinksConfirm links={state.links ?? []} />
    </section>
  );
}
