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
      <span className="rounded bg-indigo-500/15 border border-indigo-500/30 px-1.5 py-0.5 text-xs font-medium text-indigo-300">
        EQUIPAMENTO PRÓPRIO
      </span>
    );
  }
  if (status !== 'LIGADO') {
    return (
      <span className="rounded bg-zinc-500/15 border border-zinc-500/30 px-1.5 py-0.5 text-xs font-medium text-zinc-400">
        DESLIGADO (não cobrado)
      </span>
    );
  }

  if (activationStatus === 'ATIVO') {
    return (
      <span className="rounded bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.5 text-xs font-medium text-emerald-400">
        LICENÇA ATIVA
      </span>
    );
  }

  if (activationStatus === 'BLOQUEADO') {
    return (
      <span className="rounded bg-rose-500/15 border border-rose-500/30 px-1.5 py-0.5 text-xs font-medium text-rose-400">
        LICENÇA BLOQUEADA
      </span>
    );
  }

  if (activationStatus === 'DESATIVADO') {
    return (
      <span className="rounded bg-zinc-500/15 border border-zinc-500/30 px-1.5 py-0.5 text-xs font-medium text-zinc-400">
        LICENÇA DESLIGADA
      </span>
    );
  }

  return (
    <span
      title={PENDING_HINT}
      className="rounded bg-amber-500/15 border border-amber-500/30 px-1.5 py-0.5 text-xs font-medium text-amber-400"
    >
      AGUARDANDO PAGAMENTO
    </span>
  );
};
