'use client';

import Link from 'next/link';
import { useActionState, useEffect, useRef } from 'react';
import { Modal } from '@/design-system/primitives/modal';
import { applyReceiptLinksAction } from '@/modules/contracts/server/receipt-link-actions';
import type { DetectedReceiptLink } from '@/modules/contracts/domain/receipt-link';

type ReceiptLinkActionState = { readonly ok: boolean; readonly message: string };
const initialLinkState: ReceiptLinkActionState = { ok: false, message: '' };

export function ReceiptLinksModal({
  links,
  isOpen,
  onClose,
  onSuccess,
}: {
  readonly links: readonly DetectedReceiptLink[];
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly onSuccess?: () => void;
}) {
  const [state, formAction, isPending] = useActionState(applyReceiptLinksAction, initialLinkState);
  const notifiedSuccessRef = useRef(false);

  useEffect(() => {
    if (!state.ok || notifiedSuccessRef.current) return;
    notifiedSuccessRef.current = true;
    onSuccess?.();
  }, [state.ok, onSuccess]);

  const serialNumbers = links.map((link) => link.serialNumber).join(',');
  const uniqueAccounts = Array.from(
    new Map(links.map((link) => [link.accountId, { accountId: link.accountId, accountName: link.accountName }])).values(),
  );

  return (
    <Modal
      isOpen={isOpen && links.length > 0}
      onClose={onClose}
      confirmOnDismiss={false}
      size="lg"
      title={state.ok ? 'Vínculos aplicados com sucesso' : 'Confirme os vínculos detectados'}
      description={
        state.ok
          ? 'Os equipamentos já estão vinculados às contas dos clientes e prontos para ativação.'
          : 'Os seriais abaixo chegaram para ativos que aguardavam remessa. Confirme para vincular automaticamente e dar baixa no estoque.'
      }
    >
      <div className="flex flex-col gap-2">
        {links.map((link) => (
          <div key={link.itemId} className="rounded border border-[var(--color-border-subtle)] bg-[var(--surface-subtle)] p-2.5 text-xs">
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

      {state.ok ? (
        <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded border border-[var(--color-border-subtle)] px-3 py-1.5 text-xs text-[var(--color-text-secondary)] hover:bg-[var(--surface-inset)]">
            Fechar
          </button>
          {uniqueAccounts.map((account) => (
            <Link
              key={account.accountId}
              href={`/painel/consumidores/${account.accountId}`}
              className="rounded bg-[var(--accent-brand)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)]"
            >
              Abrir {account.accountName} e Solicitar 1º Boleto
            </Link>
          ))}
        </div>
      ) : (
        <form action={formAction} className="mt-4 flex items-center justify-end gap-3">
          <input type="hidden" name="serialNumbers" value={serialNumbers} />
          <button type="button" onClick={onClose} disabled={isPending} className="rounded border border-[var(--color-border-subtle)] px-3 py-1.5 text-xs text-[var(--color-text-secondary)] hover:bg-[var(--surface-inset)]">
            Agora não
          </button>
          <button type="submit" disabled={isPending} aria-busy={isPending} className="rounded bg-[var(--accent-brand)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)] disabled:opacity-50">
            {isPending ? 'Vinculando…' : `Confirmar ${links.length} vínculo(s)`}
          </button>
        </form>
      )}
    </Modal>
  );
}
