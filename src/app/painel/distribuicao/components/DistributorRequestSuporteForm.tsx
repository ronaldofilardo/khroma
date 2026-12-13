'use client';

import { useState } from 'react';

export type InitialRequestData = {
  readonly originRequestId?: string;
  readonly productId?: string;
  readonly quantity?: number;
  readonly notes?: string;
};

type FormProps = {
  readonly formAction: (payload: FormData) => void;
  readonly isPending: boolean;
  readonly products: readonly { readonly id: string; readonly code: string; readonly name: string; readonly description?: string | null }[];
  readonly initialData?: InitialRequestData | null;
  readonly onClose: () => void;
};

export function DistributorRequestSuporteForm({
  formAction,
  isPending,
  products,
  initialData,
  onClose,
}: FormProps) {
  const [selectedProductId, setSelectedProductId] = useState(initialData?.productId ?? '');
  const selectedProduct = products.find((prod) => prod.id === selectedProductId);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {initialData?.originRequestId && (
        <input type="hidden" name="originRequestId" value={initialData.originRequestId} />
      )}
      <div>
        <label htmlFor="modalProductId" className="block text-xs font-semibold text-[var(--color-text-primary)] mb-1">
          Modelo de Hardware:
        </label>
        <select
          id="modalProductId"
          name="productId"
          value={selectedProductId}
          onChange={(event) => setSelectedProductId(event.target.value)}
          required
          className="w-full rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-3 py-2 text-xs text-[var(--color-text-primary)]"
        >
          <option value="">Selecione o modelo do catálogo...</option>
          {products.map((prod) => (
            <option key={prod.id} value={prod.id}>{prod.code} — {prod.name}</option>
          ))}
        </select>
        {selectedProduct?.description && (
          <p className="mt-1 text-[11px] text-[var(--color-text-secondary)] italic">
            ℹ️ {selectedProduct.description}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="modalQuantity" className="block text-xs font-semibold text-[var(--color-text-primary)] mb-1">
          Quantidade:
        </label>
        <input
          id="modalQuantity"
          type="number"
          name="quantity"
          min={1}
          max={100}
          defaultValue={initialData?.quantity ?? 1}
          required
          className="w-full rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-3 py-2 text-xs text-[var(--color-text-primary)] font-mono"
        />
      </div>

      <div>
        <label htmlFor="modalNotes" className="block text-xs font-semibold text-[var(--color-text-primary)] mb-1">
          Observações / Justificativa (Opcional):
        </label>
        <textarea
          id="modalNotes"
          name="notes"
          rows={2}
          defaultValue={initialData?.notes ?? ''}
          placeholder="Ex: Reposição de estoque ou remessa para atender demanda do integrador X..."
          className="w-full rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-2.5 text-xs text-[var(--color-text-primary)]"
        />
      </div>

      <div className="flex justify-end gap-2 pt-2 border-t border-[var(--color-border-subtle)]">
        <button type="button" onClick={onClose} disabled={isPending} className="rounded border border-[var(--color-border-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-subtle)]">
          Cancelar
        </button>
        <button type="submit" disabled={isPending} className="rounded bg-[var(--accent-brand)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)] transition-colors">
          {isPending ? 'Enviando Pedido...' : 'Enviar Pedido ao Suporte'}
        </button>
      </div>
    </form>
  );
}
