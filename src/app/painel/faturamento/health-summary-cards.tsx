import { Heading } from '@/design-system/typography/heading';
import { formatMoney } from '@/app/painel/faturamento/amount-format';
import type { FaturamentoHealthSummary } from '@/modules/billing/domain/faturamento-types';

const CARD_LABEL = 'text-xs text-[var(--text-muted)]';
const CARD_VALUE = 'text-lg font-bold text-[var(--text-primary)]';

type Highlight = {
  readonly border: string;
  readonly surface: string;
  readonly label: string;
  readonly value: string;
};

const PENDING: Highlight = {
  border: 'border-[var(--status-pending-border)]',
  surface: 'bg-[var(--status-pending-surface)]',
  label: 'text-[var(--status-pending-text)]',
  value: 'text-[var(--status-pending-text)]',
};

const ACTIVE: Highlight = {
  border: 'border-[var(--status-active-border)]',
  surface: 'bg-[var(--status-active-surface)]',
  label: 'text-[var(--status-active-text)]',
  value: 'text-[var(--status-active-text)]',
};

const DANGER: Highlight = {
  border: 'border-[var(--status-danger-border)]',
  surface: 'bg-[var(--status-danger-surface)]',
  label: 'text-[var(--status-danger-text)]',
  value: 'text-[var(--status-danger-text)]',
};

function SummaryCard({
  label,
  value,
  highlight,
}: {
  readonly label: string;
  readonly value: string;
  readonly highlight?: Highlight;
}) {
  const tone = highlight ?? {
    border: 'border-[var(--border-default)]',
    surface: 'bg-[var(--surface-card)]',
    label: CARD_LABEL,
    value: CARD_VALUE,
  };
  return (
    <div className={`min-w-0 rounded-[var(--radius-md)] border p-3 ${tone.border} ${tone.surface}`}>
      <div className={`text-xs leading-snug ${tone.label}`}>{label}</div>
      <div className={`mt-0.5 whitespace-nowrap text-base font-bold tabular-nums leading-tight ${tone.value}`}>{value}</div>
    </div>
  );
}

export function HealthSummaryCards({ summary }: { readonly summary: FaturamentoHealthSummary }) {
  return (
    <div className="flex flex-col gap-3">
      <Heading as="h2" variant="h3">
        Saúde Financeira & Ativações
      </Heading>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-7">
        <SummaryCard label="Total Faturado" value={formatMoney(summary.totalBilled)} />
        <SummaryCard
          label="Total Recebido"
          value={formatMoney(summary.totalReceived)}
          highlight={ACTIVE}
        />
        <SummaryCard
          label="Em Atraso"
          value={formatMoney(summary.totalOverdue)}
          highlight={DANGER}
        />
        <SummaryCard
          label="Aguardando Ativação"
          value={String(summary.waitingActivationCount)}
          highlight={PENDING}
        />
        <SummaryCard
          label="Ativados"
          value={String(summary.activatedCount)}
          highlight={ACTIVE}
        />
        <SummaryCard
          label="Bloqueados"
          value={String(summary.blockedCount)}
          highlight={DANGER}
        />
        <SummaryCard label="Desativados" value={String(summary.deactivatedCount)} />
      </div>
    </div>
  );
}
