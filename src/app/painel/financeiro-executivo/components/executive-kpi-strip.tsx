import type { ExecutiveDashboardData } from '@/modules/billing/server/executive-dashboard-types';
import { formatCurrencyBrl } from './executive-format';

type KpiCardSpec = {
  readonly label: string;
  readonly value: string;
  readonly hint: string;
  readonly tone: 'default' | 'brand' | 'trust' | 'danger';
};

const VALUE_TONE_CLASS: Record<KpiCardSpec['tone'], string> = {
  default: 'text-[var(--text-primary)]',
  brand: 'text-[var(--accent-brand-text)]',
  trust: 'text-[var(--accent-trust)]',
  danger: 'text-[var(--status-danger-text)]',
};

export function ExecutiveKpiStrip({
  kpis,
}: {
  readonly kpis: ExecutiveDashboardData['kpis'];
}) {
  const cards: readonly KpiCardSpec[] = [
    {
      label: 'Receita líquida SUPORTE',
      value: formatCurrencyBrl(kpis.supportNetRevenue),
      hint: 'Após repasses a fornecedor e gestor, somando taxa R$ 2,00.',
      tone: 'brand',
    },
    {
      label: 'MRR de serviços',
      value: formatCurrencyBrl(kpis.serviceMrr),
      hint: 'Receita recorrente contínua de licenças no período.',
      tone: 'default',
    },
    {
      label: 'Comodato do mês',
      value: formatCurrencyBrl(kpis.comodatoMonthlyRevenue),
      hint: 'Parcelas finitas de equipamento (24/36/48 meses).',
      tone: 'trust',
    },
    {
      label: 'Em atraso acima de 30 dias',
      value: formatCurrencyBrl(kpis.overdueOver30Amount),
      hint: 'Parcelas críticas com risco de virar retirada.',
      tone: kpis.overdueOver30Amount > 0 ? 'danger' : 'default',
    },
  ];

  return (
    <section aria-label="Indicadores executivos principais" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <article
          key={card.label}
          className="flex flex-col justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4"
        >
          <p className="text-sm font-medium text-[var(--text-secondary)]">{card.label}</p>
          <p className={`font-mono text-2xl font-semibold tabular-nums ${VALUE_TONE_CLASS[card.tone]}`}>
            {card.value}
          </p>
          <p className="text-xs text-[var(--text-muted)]">{card.hint}</p>
        </article>
      ))}
    </section>
  );
}
