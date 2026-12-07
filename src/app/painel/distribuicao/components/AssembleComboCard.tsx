'use client';

import { useState } from 'react';
import type { EquipmentItemDto, IntegratorOptionDto } from '../types';
import { AssembleComboModal } from './AssembleComboModal';

type CardProps = {
  readonly readyStock: readonly EquipmentItemDto[];
  readonly integrators: readonly IntegratorOptionDto[];
};

export function AssembleComboCard({ readyStock, integrators }: CardProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <section className="rounded-lg border border-indigo-500/30 bg-indigo-500/5 p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <div className="flex items-center gap-2">
          <span className="text-base">📦</span>
          <h3 className="text-sm font-bold text-[var(--color-text-primary)]">
            Montagem de Personalização Plug & Play (Equipamento + Câmeras)
          </h3>
        </div>
        <p className="text-xs text-[var(--color-text-secondary)] mt-0.5 max-w-xl">
          Cruze os números de série de equipamentos e câmeras para que a remessa chegue ao integrador pronta para conectar.
        </p>
      </div>

      <button
        type="button"
        disabled={readyStock.length < 2 || integrators.length === 0}
        onClick={() => setIsOpen(true)}
        className="rounded bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-40 transition-colors whitespace-nowrap self-start sm:self-auto"
      >
        + Montar Nova Personalização
      </button>

      {isOpen && (
        <AssembleComboModal
          isOpen={true}
          onClose={() => setIsOpen(false)}
          readyStock={readyStock}
          integrators={integrators}
        />
      )}
    </section>
  );
}
