'use client';

import { useActionState, useEffect, useState } from 'react';
import { confirmReceiptAction } from '@/modules/equipment/server/custody-actions';
import { initialCustodyActionState, type EquipmentItemDto } from '../types';
import { ConfirmBatchReceiptModal } from './ConfirmBatchReceiptModal';

type SelectedBatchState = { readonly code: string; readonly records: EquipmentItemDto[] } | null;

export function InTransitSection({ equipmentList }: { readonly equipmentList: readonly EquipmentItemDto[] }) {
  const inTransit = equipmentList.filter((equipment) => equipment.status === 'EM_TRANSITO_GESTOR');
  const [state, formAction, isPending] = useActionState(confirmReceiptAction, initialCustodyActionState);
  const [selectedBatch, setSelectedBatch] = useState<SelectedBatchState>(null);

  useEffect(() => {
    if (state.ok) setSelectedBatch(null);
  }, [state.ok]);

  const batches = inTransit.reduce((acc, equipment) => {
    const code = equipment.batch?.code ?? 'Sem Lote Vinculado';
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
        <div className={`mb-4 rounded p-3 text-xs font-semibold ${state.ok ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-400' : 'border border-red-500/30 bg-red-500/10 text-red-400'}`}>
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
            <div key={batchCode} className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3 mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-300">Lote / Remessa:</span>
                  <span className="font-mono font-bold text-xs bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 px-2 py-0.5 rounded">{batchCode}</span>
                  <span className="text-xs text-slate-400 ml-1">({batchEquipments.length} peças a conferir)</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedBatch({ code: batchCode, records: batchEquipments })}
                  className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 transition-colors shadow-sm self-start sm:self-auto"
                >
                  📦 Conferir e Aceitar Lote Todo ({batchEquipments.length})
                </button>
              </div>

              <div className="flex flex-col gap-2">
                {batchEquipments.map((equipment) => (
                  <div key={equipment.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-2.5 rounded-lg border border-slate-800/60 bg-slate-950/40 hover:bg-slate-800/30 transition-colors gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono font-bold text-xs text-white bg-slate-800/80 border border-slate-700/60 px-2 py-0.5 rounded">{equipment.serialNumber}</span>
                      <span className="text-xs text-slate-300 font-medium">— {equipment.product.name}</span>
                    </div>
                    <form action={formAction}>
                      <input type="hidden" name="serialNumbers" value={equipment.serialNumber} />
                      <input type="hidden" name="stage" value="GESTOR" />
                      <button type="submit" disabled={isPending} className="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 hover:border-emerald-500/60 transition-colors">
                        Aceitar Unidade
                      </button>
                    </form>
                  </div>
                ))}
              </div>
            </div>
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
        />
      )}
    </section>
  );
}
