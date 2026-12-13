'use client';

import { TransportInvoiceField } from '@/app/painel/components/TransportInvoiceField';

export function AssembleKitFormFooter({
  isPending,
  canSubmit,
  onClose,
}: {
  readonly isPending: boolean;
  readonly canSubmit: boolean;
  readonly onClose: () => void;
}) {
  return (
    <>
      <TransportInvoiceField id="assembleKitTransportInvoice" />
      <div className="flex justify-end gap-2 pt-3 border-t border-[var(--color-border-subtle)]">
        <button type="button" onClick={onClose} className="px-3 py-1.5 rounded border border-[var(--color-border-subtle)] font-semibold">
          Cancelar
        </button>
        <button
          type="submit"
          disabled={isPending || !canSubmit}
          className="px-4 py-1.5 rounded bg-[var(--accent-brand)] text-[var(--accent-brand-contrast)] font-semibold hover:bg-[var(--accent-brand-hover)] disabled:opacity-50"
        >
          {isPending ? 'Montando e Despachando...' : 'Montar & Despachar Kit'}
        </button>
      </div>
    </>
  );
}
