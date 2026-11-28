'use client';

import { useState } from 'react';
import type { BatchItemDto, OptionDto } from '../types';
import { BatchStatusBadge } from './BatchStatusBadge';
import { BatchSerialDesktopInputModal } from './BatchSerialDesktopInputModal';

export function BatchesListCard({
  batches,
  products = [],
  onOpenCreateModal,
}: {
  readonly batches: readonly BatchItemDto[];
  readonly products?: readonly OptionDto[];
  readonly onOpenCreateModal: () => void;
}) {
  const [selectedBatch, setSelectedBatch] = useState<BatchItemDto | null>(null);

  return (
    <section className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6 shadow-sm">
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[var(--color-text-primary)]">
            1. Lotes de Entrada de Hardware (Fornecedores & SPEs)
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Remessas recebidas no estoque central. Lotes abertos aceitam entrada de seriais a qualquer momento.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenCreateModal}
          className="rounded bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors self-start sm:self-auto"
        >
          + Dar Entrada em Novo Lote
        </button>
      </div>

      {batches.length === 0 ? (
        <div className="rounded border border-dashed border-[var(--color-border-subtle)] p-6 text-center text-xs text-[var(--color-text-muted)]">
          Nenhum lote de fornecedor cadastrado no sistema.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--color-border-subtle)] text-[var(--color-text-secondary)]">
              <tr>
                <th className="py-2 font-medium">Lote / NF</th>
                <th className="py-2 font-medium">Status & Progresso</th>
                <th className="py-2 font-medium">Fornecedor</th>
                <th className="py-2 font-medium">Estoque Central</th>
                <th className="py-2 font-medium">Em Campo</th>
                <th className="py-2 font-medium">Data</th>
                <th className="py-2 font-medium text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border-subtle)]">
              {batches.map((batch) => {
                const total = batch.inventories.length;
                const central = batch.inventories.filter((entry) => entry.status === 'EM_ESTOQUE').length;
                const distributed = total - central;
                const isCompleted = batch.status === 'CONCLUIDO' || total >= batch.expectedQuantity;

                return (
                  <tr key={batch.id} className="hover:bg-[var(--color-surface-subtle)]">
                    <td className="py-3 font-mono font-bold text-[var(--color-text-primary)]">{batch.code}</td>
                    <td className="py-3">
                      <BatchStatusBadge status={batch.status} currentCount={total} expectedQuantity={batch.expectedQuantity} />
                    </td>
                    <td className="py-3 text-[var(--color-text-primary)]">{batch.supplier.name}</td>
                    <td className="py-3"><span className="rounded bg-emerald-100 px-2 py-0.5 text-emerald-800 font-bold">{central}</span></td>
                    <td className="py-3"><span className="rounded bg-blue-100 px-2 py-0.5 text-blue-800 font-bold">{distributed}</span></td>
                    <td className="py-3 text-[var(--color-text-secondary)]">{new Date(batch.receivedAt).toLocaleDateString('pt-BR')}</td>
                    <td className="py-3 text-right">
                      {!isCompleted ? (
                        <button
                          type="button"
                          onClick={() => setSelectedBatch(batch)}
                          className="rounded border border-indigo-500/40 bg-indigo-50 px-2 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors"
                        >
                          + Inserir Seriais
                        </button>
                      ) : (
                        <span className="text-[11px] text-[var(--color-text-muted)] italic">Finalizado</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <BatchSerialDesktopInputModal batch={selectedBatch} products={products} onClose={() => setSelectedBatch(null)} />
    </section>
  );
}
