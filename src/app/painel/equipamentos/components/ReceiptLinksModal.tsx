'use client';

import { useActionState, useEffect } from 'react';
import { applyReceiptLinksAction } from '@/modules/contracts/server/receipt-link-actions';
import type { DetectedReceiptLink } from '@/modules/contracts/domain/receipt-link';

type ReceiptLinkActionState = { readonly ok: boolean; readonly message: string };

const initialLinkState: ReceiptLinkActionState = { ok: false, message: '' };

export function ReceiptLinksModal({
  links,
  isOpen,
  onClose,
}: {
  readonly links: readonly DetectedReceiptLink[];
  readonly isOpen: boolean;
  readonly onClose: () => void;
}) {
  const [state, formAction, isPending] = useActionState(applyReceiptLinksAction, initialLinkState);

  useEffect(() => {
    if (state.ok) onClose();
  }, [state.ok, onClose]);

  if (!isOpen || links.length === 0) return null;

  const serialNumbers = links.map((link) => link.serialNumber).join(',');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-5 shadow-xl">
        <h3 className="text-sm font-bold text-[var(--color-text-primary)]">
          Confirme os vínculos detectados
        </h3>
        <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
          Os seriais abaixo chegaram para ativos que aguardavam remessa. Confirme para vincular
          automaticamente e dar baixa no estoque.
        </p>

        <div className="mt-4 flex flex-col gap-2">
          {links.map((link) => (
            <div
              key={link.itemId}
              className="rounded border border-[var(--color-border-subtle)] bg-[var(--surface-subtle)] p-2.5 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-bold text-indigo-400">{link.serialNumber}</span>
                <span className="text-emerald-400">→ {link.accountName}</span>
              </div>
              <div className="mt-1 text-[var(--text-secondary)]">
                {link.itemDescription} — {link.productLabel}
              </div>
            </div>
          ))}
        </div>

        {state.message && (
          <div className={`mt-3 rounded p-2 text-xs font-semibold ${state.ok ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
            {state.message}
          </div>
        )}

        <form action={formAction} className="mt-4 flex items-center justify-end gap-3">
          <input type="hidden" name="serialNumbers" value={serialNumbers} />
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="rounded border border-[var(--color-border-subtle)] px-3 py-1.5 text-xs text-[var(--color-text-secondary)] hover:bg-[var(--surface-inset)]"
          >
            Agora não
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="rounded bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {isPending ? 'Vinculando…' : `Confirmar ${links.length} vínculo(s)`}
          </button>
        </form>
      </div>
    </div>
  );
}
