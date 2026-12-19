import type { PortfolioConsumerDto } from '@/modules/hierarchy/server/gestor-portfolio-read';
import { XeqmateSignalBadge } from '@/design-system/feedback/xeqmate-signal-badge';
import { PortfolioChargeStatusBadge } from './PortfolioChargeStatusBadge';

const TRIGGER_REASON_LABEL: Readonly<Record<string, string>> = {
  LICENSE_ACTIVATED: '1ª licença ativada',
  CLOSING_SETTLED: 'Fechamento quitado',
  CLOSING_PARTIAL_SETTLED: 'Fechamento parcial quitado',
  COMODATO_PAID: 'Comodato pago',
  ACCESS_BLOCKED: 'Inadimplência',
  ACCESS_RELEASED: 'Bloqueio liberado',
  SERVICE_REVOKED: 'Cobrança estornada',
  MANUALLY_DISABLED: 'Desligado pelo integrador',
  SUPPORT_SIMULATED_RELEASE: 'Liberação manual',
  SUPPORT_SIMULATED_CUT: 'Corte simulado',
};

export function ConsumerPortfolioRow({ consumer }: { readonly consumer: PortfolioConsumerDto }) {
  const triggerLabel = consumer.xeqmateSignal.lastTrigger
    ? (TRIGGER_REASON_LABEL[consumer.xeqmateSignal.lastTrigger] ?? null)
    : null;

  return (
    <tr className="hover:bg-[var(--color-surface-subtle)]">
      <td className="px-4 py-3 font-medium text-[var(--color-text-primary)]">
        <div>{consumer.name}</div>
        <div className="text-[10px] text-[var(--color-text-muted)]">{consumer.documentMasked}</div>
      </td>
      <td className="px-4 py-3 text-[var(--color-text-secondary)]">{consumer.integratorName}</td>
      <td className="px-4 py-3 text-center">
        <span className="rounded-full bg-[var(--status-info-surface)] px-2 py-0.5 text-[10px] font-bold text-[var(--status-info-text)]">
          {consumer.activeContractsCount} paga(s)
        </span>
      </td>
      <td className="px-4 py-3">
        <div className="flex flex-wrap gap-1 max-w-xs">
          {consumer.equipmentSerials.length === 0 ? (
            <span className="text-[10px] text-[var(--color-text-muted)]">Sem equipamento</span>
          ) : (
            consumer.equipmentSerials.map((serial) => (
              <span key={serial} className="rounded bg-[var(--surface-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--color-text-primary)]">
                {serial}
              </span>
            ))
          )}
        </div>
      </td>
      <td className="px-4 py-3">
        <div className="flex flex-col items-start gap-0.5">
          <XeqmateSignalBadge status={consumer.xeqmateSignal.status} lastPulseAt={consumer.xeqmateSignal.lastPulseAt} triggerLabel={triggerLabel} />
          {triggerLabel && <span className="text-[10px] text-[var(--color-text-muted)]">{triggerLabel}</span>}
        </div>
      </td>
      <td className="px-4 py-3 text-right">
        <PortfolioChargeStatusBadge status={consumer.latestChargeStatus} />
      </td>
    </tr>
  );
}
