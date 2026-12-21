import type { GestorPortfolioKpis } from '@/modules/billing/server/gestor-health-read-service';

/** Grade de 5 KPIs comerciais da carteira do gestor (zero valores cobrados do cliente final). */
export function GestorKpiGrid({ kpis }: { readonly kpis: GestorPortfolioKpis }) {
  const adherenceLabel = kpis.adherence.ratePercent === null ? '—' : `${kpis.adherence.ratePercent}%`;
  const adherenceSub =
    kpis.adherence.totalCount === 0
      ? 'Sem parcelas no mês'
      : `${kpis.adherence.paidCount} de ${kpis.adherence.totalCount} pagas no mês`;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
      <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4">
        <div className="text-xs font-medium text-[var(--text-muted)]">Integradores ativos</div>
        <div className="mt-2 text-2xl font-extrabold tabular-nums text-[var(--text-primary)]">
          {kpis.activeIntegratorsCount}
        </div>
        <div className="mt-1 text-xs text-[var(--text-secondary)]">Empresas na carteira</div>
      </div>

      <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4">
        <div className="text-xs font-medium text-[var(--text-muted)]">Adimplência da carteira</div>
        <div className="mt-2 text-2xl font-extrabold tabular-nums text-[var(--text-primary)]">
          {adherenceLabel}
        </div>
        <div className="mt-1 text-xs text-[var(--text-secondary)]">{adherenceSub}</div>
      </div>

      <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4">
        <div className="text-xs font-medium text-[var(--text-muted)]">Parcelas em atraso</div>
        <div className="mt-2 text-2xl font-extrabold tabular-nums text-[var(--text-primary)]">
          {kpis.overdueTotalCount}
        </div>
        <div className="mt-1 text-[11px] text-[var(--text-secondary)]">
          1–30d: {kpis.overdue1to30Count} · 31–60d: {kpis.overdue31to60Count} · &gt;60d: {kpis.overdue60PlusCount}
        </div>
      </div>

      <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4">
        <div className="text-xs font-medium text-[var(--text-muted)]">Clientes e licenças</div>
        <div className="mt-2 text-2xl font-extrabold tabular-nums text-[var(--text-primary)]">
          {kpis.activeConsumersCount}
        </div>
        <div className="mt-1 text-xs text-[var(--text-secondary)]">
          {kpis.activeLicensesCount} licença(s) ligada(s)
        </div>
      </div>

      <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4">
        <div className="text-xs font-medium text-[var(--text-muted)]">Contestações abertas</div>
        <div className="mt-2 text-2xl font-extrabold tabular-nums text-[var(--text-primary)]">
          {kpis.openDisputesCount}
        </div>
        <div className="mt-1 text-xs text-[var(--text-secondary)]">Aguardando decisão</div>
      </div>
    </div>
  );
}
