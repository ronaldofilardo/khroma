'use client';

import { useActionState, useEffect, useState } from 'react';
import { createEquipmentRequestAction } from '@/modules/equipment/server/equipment-request-actions';
import { INPUT_CLASS } from '@/design-system/tokens/input';
import { initialRequestActionState } from '../types';
import { ComboRequestFields } from './ComboRequestFields';

type OptionProduct = {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly description?: string | null;
};

type OptionConsumer = {
  readonly id: string;
  readonly name: string;
};

type ModalProps = {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly hardwareProducts: readonly OptionProduct[];
  readonly consumerAccounts?: readonly OptionConsumer[];
  readonly routingInfo: { readonly destination: string; readonly targetName: string };
};

export function RequestEquipmentModal({ isOpen, onClose, hardwareProducts, consumerAccounts = [], routingInfo }: ModalProps) {
  const [state, formAction, isPending] = useActionState(createEquipmentRequestAction, initialRequestActionState);
  const [selectedProductId, setSelectedProductId] = useState('');
  const selectedProduct = hardwareProducts.find((prod) => prod.id === selectedProductId);

  useEffect(() => {
    if (state.ok) onClose();
  }, [state.ok, onClose]);

  if (!isOpen) return null;

  const cameraProducts = hardwareProducts.filter((prod) =>
    prod.name.toLowerCase().includes('cam') || prod.code.toLowerCase().includes('cam'),
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-lg border border-[var(--border-default)] bg-[var(--surface-overlay)] p-6 shadow-xl max-h-[92vh] overflow-y-auto">
        <div className="mb-4 flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <h2 className="text-base font-bold text-[var(--text-primary)]">📦 Solicitar Nova Remessa / Combo</h2>
          <button type="button" onClick={onClose} className="text-[var(--text-muted)] hover:text-[var(--text-primary)]">✕</button>
        </div>

        <div className="mb-4 rounded-md border border-indigo-500/30 bg-indigo-500/10 p-3 text-xs">
          <span className="font-semibold text-indigo-400 block mb-0.5">Destinatário do Pedido:</span>
          <div className="font-bold text-[var(--text-primary)]">{routingInfo.targetName}</div>
        </div>

        {state.message && (
          <div className={`mb-4 rounded p-2.5 text-xs font-semibold ${state.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>
            {state.message}
          </div>
        )}

        <form action={formAction} className="flex flex-col gap-3.5 text-xs">
          <div>
            <label htmlFor="req-product" className="block font-semibold mb-1 text-[var(--text-primary)]">Totem / Hardware:</label>
            <select
              id="req-product"
              name="productId"
              value={selectedProductId}
              onChange={(event) => setSelectedProductId(event.target.value)}
              required
              className={INPUT_CLASS}
            >
              <option value="">Selecione o totem de hardware...</option>
              {hardwareProducts.map((prod) => (
                <option key={prod.id} value={prod.id}>{prod.code} — {prod.name}</option>
              ))}
            </select>
            {selectedProduct?.description && (
              <p className="mt-1 text-[11px] text-[var(--text-secondary)] italic">ℹ️ {selectedProduct.description}</p>
            )}
          </div>

          <div>
            <label htmlFor="req-quantity" className="block font-semibold mb-1 text-[var(--text-primary)]">Quantidade de Totens:</label>
            <input id="req-quantity" type="number" name="quantity" min={1} max={100} defaultValue={1} required className={INPUT_CLASS} />
          </div>

          <ComboRequestFields
            consumerAccounts={consumerAccounts}
            cameraProducts={cameraProducts.length > 0 ? cameraProducts : hardwareProducts}
          />

          <div>
            <label htmlFor="req-notes" className="block font-semibold mb-1 text-[var(--text-primary)]">Notas (Opcional):</label>
            <textarea id="req-notes" name="notes" rows={2} placeholder="Ex: Novos clientes, condomínio..." className={INPUT_CLASS} />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
            <button type="button" onClick={onClose} disabled={isPending} className="px-3 py-1.5 rounded border border-[var(--border-default)] font-semibold text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]">Cancelar</button>
            <button type="submit" disabled={isPending} className="px-4 py-1.5 rounded bg-indigo-600 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">{isPending ? 'Enviando...' : 'Confirmar Pedido'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
