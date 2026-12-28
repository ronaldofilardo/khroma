'use client';

import { useActionState, useEffect, useState } from 'react';
import { createEquipmentRequestAction } from '@/modules/equipment/server/equipment-request-actions';
import { Modal } from '@/design-system/primitives/modal';
import { INPUT_CLASS } from '@/design-system/tokens/input';
import { initialRequestActionState } from '../types';
import { KitRequestFields } from './KitRequestFields';

type OptionProduct = { readonly id: string; readonly code: string; readonly name: string; readonly description?: string | null };
type OptionConsumer = { readonly id: string; readonly name: string };
type ModalProps = {
  readonly isOpen: boolean; readonly onClose: () => void; readonly onSuccess?: () => void;
  readonly hardwareProducts: readonly OptionProduct[]; readonly consumerAccounts?: readonly OptionConsumer[];
  readonly routingInfo: { readonly destination: string; readonly targetName: string };
};

const normalizeText = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function RequestEquipmentModal({ isOpen, onClose, onSuccess, hardwareProducts, consumerAccounts = [], routingInfo }: ModalProps) {
  const [state, formAction, isPending] = useActionState(createEquipmentRequestAction, initialRequestActionState);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [isKit, setIsKit] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const selectedProduct = hardwareProducts.find((prod) => prod.id === selectedProductId);

  useEffect(() => {
    if (!state.ok) return;
    onSuccess?.();
    onClose();
  }, [state, onSuccess, onClose]);

  const canRequestKit = routingInfo.destination !== 'SUPORTE_CENTRAL';
  const candidateCameras = hardwareProducts.filter((prod) => prod.id !== selectedProductId);
  const cameraProducts = candidateCameras.filter((prod) =>
    normalizeText(prod.name).includes('cam') || normalizeText(prod.code).includes('cam'),
  );

  return (
    <Modal isOpen={isOpen} onClose={onClose} confirmOnDismiss={false} size="lg" title="Solicitar Nova Remessa / Kit">
      <div className="mb-4 rounded-md border border-[var(--status-info-border)] bg-[var(--status-info-surface)] p-3 text-xs">
        <span className="font-semibold text-[var(--status-info-text)] block mb-0.5">Destinatário do Pedido:</span>
        <div className="font-bold text-[var(--text-primary)]">{routingInfo.targetName}</div>
      </div>

      {state.message && (
        <div className={`mb-4 rounded p-2.5 text-xs font-semibold ${state.ok ? 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]' : 'bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]'}`}>
          {state.message}
        </div>
      )}

      <form action={formAction} className="flex flex-col gap-3.5 text-xs">
        <div>
          <label htmlFor="req-product" className="block font-semibold mb-1 text-[var(--text-primary)]">Produto de hardware:</label>
          <select id="req-product" name="productId" value={selectedProductId} onChange={(event) => setSelectedProductId(event.target.value)} required className={INPUT_CLASS}>
            <option value="">Selecione o produto...</option>
            {hardwareProducts.map((prod) => (
              <option key={prod.id} value={prod.id}>{prod.code} — {prod.name}</option>
            ))}
          </select>
          {selectedProduct?.description && <p className="mt-1 text-[11px] text-[var(--text-secondary)] italic">{selectedProduct.description}</p>}
        </div>

        <div>
          <label htmlFor="req-quantity" className="block font-semibold mb-1 text-[var(--text-primary)]">
            {isKit ? 'Quantidade de Kits:' : 'Quantidade:'}
          </label>
          <input id="req-quantity" type="number" name="quantity" min={1} max={100} value={quantity} onChange={(event) => setQuantity(Number(event.target.value))} required className={INPUT_CLASS} />
        </div>

        {canRequestKit ? (
          <KitRequestFields
            isKit={isKit}
            onToggleKit={setIsKit}
            quantity={quantity}
            selectedProduct={selectedProduct}
            consumerAccounts={consumerAccounts}
            cameraProducts={cameraProducts.length > 0 ? cameraProducts : candidateCameras}
          />
        ) : (
          <p className="rounded border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-2.5 text-[11px] text-[var(--text-secondary)]">
            Solicitações de kit estão disponíveis apenas via Gestor Distribuidor. Para pedidos diretos ao Suporte Central, solicite cada item individualmente.
          </p>
        )}

        <div>
          <label htmlFor="req-notes" className="block font-semibold mb-1 text-[var(--text-primary)]">Notas (Opcional):</label>
          <textarea id="req-notes" name="notes" rows={2} placeholder="Ex: Novos clientes, condomínio..." className={INPUT_CLASS} />
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
          <button type="button" onClick={onClose} disabled={isPending} className="px-3 py-1.5 rounded border border-[var(--border-default)] font-semibold text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]">Cancelar</button>
          <button type="submit" disabled={isPending} aria-busy={isPending} className="px-4 py-1.5 rounded bg-[var(--accent-brand)] font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)] disabled:opacity-50">{isPending ? 'Enviando…' : 'Confirmar Pedido'}</button>
        </div>
      </form>
    </Modal>
  );
}
