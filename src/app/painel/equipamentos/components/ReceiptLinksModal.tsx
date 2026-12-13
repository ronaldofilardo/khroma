'use client';

import { useActionState, useEffect } from 'react';
import { Modal } from '@/design-system/primitives/modal';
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

  const serialNumbers = links.map((link) => link.serialNumber).join(',');

  return (
    <Modal
      isOpen={isOpen && links.length > 0}
      onClose={onClose}
      confirmOnDismiss={false}
      size="lg"
      title="Confirme os vínculos detectados"
      description="Os seriais abaixo chegaram para ativos que aguardavam remessa. Confirme para vincular automaticamente e dar baixa no estoque."
    >
      <div className="flex flex-col gap-2">
        {links.map((link) => (
          <div
            key={link.itemId}
            className="rounded border border-[var(--color-border-subtle)] bg-[var(--surface-subtle)] p-2.5 text-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono font-bold text-[var(--status-info-text)]">{link.serialNumber}</span>
              <span className="text-[var(--status-active-text)]">→ {link.accountName}</span>
            </div>
            <div className="mt-1 text-[var(--text-secondary)]">
              {link.itemDescription} — {link.productLabel}
            </div>
          </div>
        ))}
      </div>

      {state.message && (
        <div className={`mt-3 rounded p-2 text-xs font-semibold ${state.ok ? 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]' : 'bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]'}`}>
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
          className="rounded bg-[var(--accent-brand)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)] disabled:opacity-50"
        >
          {isPending ? 'Vinculando…' : `Confirmar ${links.length} vínculo(s)`}
        </button>
      </form>
    </Modal>
  );
}
