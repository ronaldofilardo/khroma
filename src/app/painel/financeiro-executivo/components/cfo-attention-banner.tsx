import type { CfoAlertEntry, CfoSemaphoreLevel } from '@/modules/billing/domain/cfo-health-rules';

const LEVEL_STYLES: Record<CfoSemaphoreLevel, string> = {
  ok: 'border-[var(--status-active-border)] bg-[var(--status-active-surface)] text-[var(--status-active-text)]',
  atencao: 'border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] text-[var(--status-pending-text)]',
  critico: 'border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]',
};

const LEVEL_LABELS: Record<CfoSemaphoreLevel, string> = {
  ok: 'Saudável',
  atencao: 'Atenção',
  critico: 'Prioridade',
};

export function CfoAttentionBanner({
  alerts,
}: {
  readonly alerts: readonly CfoAlertEntry[];
}) {
  if (alerts.length === 0) {
    return (
      <section
        aria-label="Sinais financeiros"
        className={`rounded-[var(--radius-md)] border px-4 py-3 text-sm ${LEVEL_STYLES.ok}`}
      >
        Sem alertas críticos neste período: atraso acima de 30 dias, contestações e retiradas estão sob controle.
      </section>
    );
  }

  return (
    <section aria-label="Alertas prioritários do CFO" className="grid grid-cols-1 gap-3 md:grid-cols-3">
      {alerts.map((alert) => (
        <article
          key={alert.id}
          className={`flex flex-col gap-1 rounded-[var(--radius-md)] border px-4 py-3 ${LEVEL_STYLES[alert.level]}`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold">{alert.title}</span>
            <span className="text-xs font-medium">{LEVEL_LABELS[alert.level]}</span>
          </div>
          <p className="text-xs opacity-90">{alert.detail}</p>
        </article>
      ))}
    </section>
  );
}
