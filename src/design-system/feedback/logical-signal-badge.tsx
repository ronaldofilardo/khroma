import type { XeqmateAccountSignalStatus } from '@/modules/equipment/domain/xeqmate-account-status-rules';

const SIGNAL_BADGE_CONFIG: Readonly<
  Record<XeqmateAccountSignalStatus, { readonly label: string; readonly className: string }>
> = {
  ATIVO: {
    label: 'Sinal: Liberado',
    className:
      'border-[var(--status-active-border)] bg-[var(--status-active-surface)] text-[var(--status-active-text)]',
  },
  AGUARDANDO_SINAL: {
    label: 'Sinal: Aguardando Liberação',
    className:
      'border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] text-[var(--status-pending-text)]',
  },
  BLOQUEADO: {
    label: 'Sinal: Cortado',
    className:
      'border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]',
  },
  INATIVO: {
    label: 'Sem sinal',
    className:
      'border-[var(--border-default)] bg-[var(--surface-subtle)] text-[var(--text-secondary)]',
  },
};

type Props = {
  readonly status: XeqmateAccountSignalStatus;
  readonly lastPulseAt?: string | null;
  readonly triggerLabel?: string | null;
  readonly hideWhenInactive?: boolean;
};

export function LogicalSignalBadge({
  status,
  lastPulseAt,
  triggerLabel,
  hideWhenInactive = false,
}: Props) {
  if (hideWhenInactive && status === 'INATIVO') return null;
  const config = SIGNAL_BADGE_CONFIG[status];
  const titleParts = [
    triggerLabel ? `Motivo: ${triggerLabel}` : null,
    lastPulseAt ? `Último pulso: ${new Date(lastPulseAt).toLocaleString('pt-BR')}` : 'Aguardando liberação do sinal',
  ].filter(Boolean);

  return (
    <span
      title={titleParts.join(' · ')}
      className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${config.className}`}
    >
      {config.label}
    </span>
  );
}
