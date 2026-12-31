import type { XeqmateAccountSignalStatus } from '@/modules/equipment/domain/xeqmate-account-status-rules';

const BADGE_CONFIG: Readonly<
  Record<XeqmateAccountSignalStatus, { readonly neutral: string; readonly partner: string; readonly className: string }>
> = {
  ATIVO: {
    neutral: 'Sinal: Liberado',
    partner: 'Sinal XEQMATE: Liberado',
    className:
      'border-[var(--status-active-border)] bg-[var(--status-active-surface)] text-[var(--status-active-text)]',
  },
  AGUARDANDO_SINAL: {
    neutral: 'Sinal: Aguardando Liberação',
    partner: 'Sinal XEQMATE: Aguardando Liberação',
    className:
      'border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] text-[var(--status-pending-text)]',
  },
  BLOQUEADO: {
    neutral: 'Sinal: Cortado',
    partner: 'Sinal XEQMATE: Cortado',
    className:
      'border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]',
  },
  INATIVO: {
    neutral: 'Sem sinal',
    partner: 'Sinal XEQMATE: Inativo',
    className:
      'border-[var(--border-default)] bg-[var(--surface-subtle)] text-[var(--text-secondary)]',
  },
};

type Props = {
  readonly status: XeqmateAccountSignalStatus;
  readonly lastPulseAt?: string | null;
  readonly triggerLabel?: string | null;
  readonly readyToRelease?: boolean;
  readonly hideWhenInactive?: boolean;
  readonly showPartnerName?: boolean;
};

export function XeqmateSignalBadge({
  status,
  lastPulseAt,
  triggerLabel,
  readyToRelease = false,
  hideWhenInactive = false,
  showPartnerName = false,
}: Props) {
  if (hideWhenInactive && status === 'INATIVO') return null;
  const config = BADGE_CONFIG[status];
  const label = status === 'AGUARDANDO_SINAL' && readyToRelease
    ? (showPartnerName ? 'OK financeiro · Aguardando XEQMATE' : 'OK financeiro · Aguardando Processador')
    : (showPartnerName ? config.partner : config.neutral);
  const titleParts = [
    triggerLabel ? `Motivo: ${triggerLabel}` : null,
    lastPulseAt ? `Último pulso: ${new Date(lastPulseAt).toLocaleString('pt-BR')}` : 'Aguardando liberação do sinal',
  ].filter(Boolean);

  return (
    <span
      title={titleParts.join(' · ')}
      className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${config.className}`}
    >
      {label}
    </span>
  );
}
