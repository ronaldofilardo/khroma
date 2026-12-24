'use client';

import type { FC } from 'react';
import type { ActivationStatus } from '@/modules/billing/domain/activation-status-rules';

interface StatusBadgeProps {
  readonly status: string;
  readonly activationStatus?: ActivationStatus;
  readonly isThirdPartyHost?: boolean;
  readonly isHardware?: boolean;
  readonly hasSerial?: boolean;
  readonly hasComodato?: boolean;
  readonly linkedServiceState?: 'ATIVO' | 'AGUARDANDO_PAGAMENTO' | 'AGUARDANDO_LOCALIZACAO' | 'NONE';
}

const PENDING_HINT =
  '1ª licença: solicitação registrada. O SUPORTE envia o boleto, o integrador informa o pagamento e o SUPORTE confirma para liberar.';

const BADGE_CLASS = {
  accentInfo: 'rounded bg-[var(--status-info-surface)] border border-[var(--status-info-border)] px-1.5 py-0.5 text-xs font-medium text-[var(--status-info-text)]',
  active: 'rounded bg-[var(--status-active-surface)] border border-[var(--status-active-border)] px-1.5 py-0.5 text-xs font-medium text-[var(--status-active-text)]',
  pending: 'rounded bg-[var(--status-pending-surface)] border border-[var(--status-pending-border)] px-1.5 py-0.5 text-xs font-medium text-[var(--status-pending-text)]',
  danger: 'rounded bg-[var(--status-danger-surface)] border border-[var(--status-danger-border)] px-1.5 py-0.5 text-xs font-medium text-[var(--status-danger-text)]',
  muted: 'rounded bg-[var(--surface-subtle)] border border-[var(--border-strong)] px-1.5 py-0.5 text-xs font-medium text-[var(--text-secondary)]',
} as const;

function HardwareStatusBadge({
  hasSerial, hasComodato, activationStatus, linkedServiceState,
}: Pick<StatusBadgeProps, 'hasSerial' | 'hasComodato' | 'activationStatus' | 'linkedServiceState'>) {
  if (!hasSerial) return <span className={BADGE_CLASS.pending}>AGUARDANDO S/N</span>;
  if (activationStatus === 'BLOQUEADO') return <span className={BADGE_CLASS.danger}>BLOQUEADO</span>;
  if (linkedServiceState === 'ATIVO' || activationStatus === 'ATIVO') {
    return <span className={BADGE_CLASS.active}>{hasComodato ? 'ATIVO (Comodato)' : 'EQUIPAMENTO ATIVO'}</span>;
  }
  if (linkedServiceState === 'AGUARDANDO_LOCALIZACAO' || activationStatus === 'AGUARDANDO_LOCALIZACAO') {
    return <span className={BADGE_CLASS.pending}>AGUARDANDO LOCALIZAÇÃO</span>;
  }
  if (linkedServiceState === 'AGUARDANDO_PAGAMENTO') {
    return <span title={PENDING_HINT} className={BADGE_CLASS.pending}>AGUARDANDO PAGAMENTO</span>;
  }
  return <span className={BADGE_CLASS.accentInfo}>INSTALADO (aguardando ativação)</span>;
}

/** Estado real do item (hardware em comodato/próprio ou licença de serviço). */
export const StatusBadge: FC<StatusBadgeProps> = ({
  status, activationStatus, isThirdPartyHost = false, isHardware = false,
  hasSerial = false, hasComodato = false, linkedServiceState,
}) => {
  if (isThirdPartyHost) return <span className={BADGE_CLASS.accentInfo}>EQUIPAMENTO PRÓPRIO</span>;
  if (isHardware) {
    return (
      <HardwareStatusBadge
        hasSerial={hasSerial} hasComodato={hasComodato}
        activationStatus={activationStatus} linkedServiceState={linkedServiceState}
      />
    );
  }
  if (status !== 'LIGADO') return <span className={BADGE_CLASS.muted}>DESLIGADO (não cobrado)</span>;
  if (activationStatus === 'ATIVO') return <span className={BADGE_CLASS.active}>LICENÇA ATIVA</span>;
  if (activationStatus === 'BLOQUEADO') return <span className={BADGE_CLASS.danger}>LICENÇA BLOQUEADA</span>;
  if (activationStatus === 'DESATIVADO') return <span className={BADGE_CLASS.muted}>LICENÇA DESLIGADA</span>;
  if (activationStatus === 'AGUARDANDO_LOCALIZACAO') return <span className={BADGE_CLASS.pending}>AGUARDANDO LOCALIZAÇÃO</span>;
  return <span title={PENDING_HINT} className={BADGE_CLASS.pending}>AGUARDANDO PAGAMENTO</span>;
};
