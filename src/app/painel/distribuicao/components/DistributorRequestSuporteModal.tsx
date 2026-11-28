'use client';

import { useActionState, useEffect } from 'react';
import { createEquipmentRequestAction } from '@/modules/equipment/server/equipment-request-actions';
import { initialRequestActionState } from '@/app/painel/equipamentos/types';
import { DistributorRequestSuporteForm, type InitialRequestData } from './DistributorRequestSuporteForm';

export type { InitialRequestData };

type ModalProps = {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly products: readonly { readonly id: string; readonly code: string; readonly name: string; readonly description?: string | null }[];
  readonly initialData?: InitialRequestData | null;
};

export function DistributorRequestSuporteModal({ isOpen, onClose, products, initialData }: ModalProps) {
  const [state, formAction, isPending] = useActionState(createEquipmentRequestAction, initialRequestActionState);

  useEffect(() => {
    if (state.ok) {
      const timer = setTimeout(onClose, 1200);
      return () => clearTimeout(timer);
    }
  }, [state.ok, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6 shadow-xl">
        <div className="mb-4">
          <h2 className="text-base font-bold text-[var(--color-text-primary)]">
            Solicitar Remessa ao Suporte Khroma
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Peça totens diretamente à fábrica/suporte central para recompor seu estoque de distribuição.
          </p>
        </div>

        {state.message && (
          <div className={`mb-4 rounded p-3 text-xs font-semibold ${state.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>
            {state.message}
          </div>
        )}

        <DistributorRequestSuporteForm
          formAction={formAction}
          isPending={isPending}
          products={products}
          initialData={initialData}
          onClose={onClose}
        />
      </div>
    </div>
  );
}
