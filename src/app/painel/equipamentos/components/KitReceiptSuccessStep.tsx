'use client';

import Link from 'next/link';
import type { KitNextConsumerTarget } from '@/modules/equipment/domain/kit-types';

type Props = {
  readonly message: string;
  readonly nextConsumer: KitNextConsumerTarget;
  readonly onClose: () => void;
};

export function KitReceiptSuccessStep({ message, nextConsumer, onClose }: Props) {
  const params = new URLSearchParams({
    tab: 'catalog',
    productId: nextConsumer.productId,
    serial: nextConsumer.serialNumber,
  });
  const targetHref = `/painel/consumidores/${nextConsumer.accountId}?${params.toString()}`;

  return (
    <div className="flex flex-col gap-4 text-xs">
      <div className="rounded border border-[var(--status-active-border)] bg-[var(--status-active-surface)] p-3 font-semibold text-[var(--status-active-text)]">
        {message}
      </div>
      <p className="text-[var(--text-secondary)]">
        Este kit foi solicitado para <strong>{nextConsumer.accountName}</strong>. Continue agora para vincular o equipamento, escolher os serviços e emitir o 1º boleto.
      </p>
      <div className="flex flex-wrap justify-end gap-2 border-t border-[var(--color-border-subtle)] pt-3">
        <button
          type="button"
          onClick={onClose}
          className="rounded border border-[var(--color-border-subtle)] px-3 py-1.5 font-semibold text-[var(--color-text-secondary)]"
        >
          Fechar
        </button>
        <Link
          href={targetHref}
          onClick={onClose}
          className="rounded bg-[var(--accent-brand)] px-4 py-1.5 font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)]"
        >
          Vincular Kit em {nextConsumer.accountName} →
        </Link>
      </div>
    </div>
  );
}
