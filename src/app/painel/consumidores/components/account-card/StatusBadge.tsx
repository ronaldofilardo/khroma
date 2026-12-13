'use client';

import type { FC } from 'react';
import type { ActivationStatus } from '@prisma/client';

interface StatusBadgeProps {
  readonly status: string;
  readonly activationStatus?: ActivationStatus;
  readonly isThirdPartyHost?: boolean;
}

const PENDING_HINT =
  '1ª licença: solicitação registrada. O SUPORTE envia o boleto, o integrador informa o pagamento e o SUPORTE confirma para liberar.';

/**
 * Estado real do item: `status` diz se é faturado; `activationStatus` diz se a
 * licença foi liberada — sem isso o item parecia ativo logo ao ser vinculado.
 */
export const StatusBadge: FC<StatusBadgeProps> = ({ status, activationStatus, isThirdPartyHost = false }) => {
  if (isThirdPartyHost && status === 'LIGADO') {
    return (
      <span className="rounded bg-[var(--status-info-surface)] border border-[var(--status-info-border)] px-1.5 py-0.5 text-xs font-medium text-[var(--status-info-text)]">
        EQUIPAMENTO PRÓPRIO
      </span>
    );
  }
  if (status !== 'LIGADO') {
    return (
      <span className="rounded bg-[var(--surface-subtle)] border border-[var(--border-strong)] px-1.5 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
        DESLIGADO (não cobrado)
      </span>
    );
  }

  if (activationStatus === 'ATIVO') {
    return (
      <span className="rounded bg-[var(--status-active-surface)] border border-[var(--status-active-border)] px-1.5 py-0.5 text-xs font-medium text-[var(--status-active-text)]">
        LICENÇA ATIVA
      </span>
    );
  }

  if (activationStatus === 'BLOQUEADO') {
    return (
      <span className="rounded bg-[var(--status-danger-surface)] border border-[var(--status-danger-border)] px-1.5 py-0.5 text-xs font-medium text-[var(--status-danger-text)]">
        LICENÇA BLOQUEADA
      </span>
    );
  }

  if (activationStatus === 'DESATIVADO') {
    return (
      <span className="rounded bg-[var(--surface-subtle)] border border-[var(--border-strong)] px-1.5 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
        LICENÇA DESLIGADA
      </span>
    );
  }

  return (
    <span
      title={PENDING_HINT}
      className="rounded bg-[var(--status-pending-surface)] border border-[var(--status-pending-border)] px-1.5 py-0.5 text-xs font-medium text-[var(--status-pending-text)]"
    >
      AGUARDANDO PAGAMENTO
    </span>
  );
};
