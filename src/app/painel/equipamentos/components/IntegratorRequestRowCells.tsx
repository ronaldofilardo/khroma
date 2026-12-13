'use client';

import type { EquipmentRequestDto } from '../types';
import { CancelRequestButton } from '@/app/painel/consumidores/components/account-card/cancel-request-button';

export function RequestModelClientCell({ requestRecord }: { readonly requestRecord: EquipmentRequestDto }) {
  return (
    <td className="py-3 font-semibold text-[var(--color-text-primary)]">
      <div className="flex flex-wrap items-center gap-1.5">
        <span>{requestRecord.product.code} — {requestRecord.product.name}</span>
        {requestRecord.isKit && (
          <span className="rounded bg-[var(--status-info-surface)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--status-info-text)]">
            KIT (+{requestRecord.kitCamerasCount ?? 4} Câms)
          </span>
        )}
      </div>
      {requestRecord.consumerAccount ? (
        <span className="block text-[11px] font-normal text-[var(--status-info-text)]">
          👤 Atendimento: <strong>{requestRecord.consumerAccount.name}</strong>
        </span>
      ) : (
        <span className="block text-[11px] font-normal text-[var(--color-text-muted)]">Estoque próprio</span>
      )}
    </td>
  );
}

export function RequestRowActionsCell({
  requestId,
  isPending,
  hasExtraDetails,
  showDetails,
  onToggleDetails,
}: {
  readonly requestId: string;
  readonly isPending: boolean;
  readonly hasExtraDetails: boolean;
  readonly showDetails: boolean;
  readonly onToggleDetails: () => void;
}) {
  return (
    <td className="py-3 text-right">
      <div className="inline-flex items-center justify-end gap-2">
        {hasExtraDetails && (
          <button
            type="button"
            aria-expanded={showDetails}
            onClick={onToggleDetails}
            className="rounded border border-[var(--color-border-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-text-primary)]"
          >
            {showDetails ? '▴ Detalhes' : '▾ Detalhes'}
          </button>
        )}
        {isPending && <CancelRequestButton requestId={requestId} />}
      </div>
    </td>
  );
}
