import Link from 'next/link';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { KhromaChevron } from '@/design-system/primitives/khroma-chevron';
import { QuickActionsGrid } from '@/app/painel/components/quick-actions-grid';
import { formatMoney } from '@/app/painel/consumidores/utils/formatters';

export type IntegratorOverviewProps = {
  readonly accountsCount: number;
  readonly activeAssetsCount: number;
  readonly contractedTotal: number;
  readonly activeMonthlyTotal: number;
  readonly openLeadsCount: number;
};

/** Visão inicial dedicada ao Integrador: carteira de clientes, faturamento e leads. */
export function IntegratorOverview({
  accountsCount,
  activeAssetsCount,
  contractedTotal,
  activeMonthlyTotal,
  openLeadsCount,
}: IntegratorOverviewProps) {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Heading as="h1" variant="h2">
            Resumo da sua operação
          </Heading>
          <Text tone="secondary" className="mt-1">
            Acompanhe seus clientes, ativos ligados, faturamento e leads atribuídos.
          </Text>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/painel/consumidores"
            className="inline-flex items-center gap-2 rounded-[var(--radius-md)] bg-[var(--accent-brand)] px-4 py-2 text-xs font-semibold text-[var(--accent-brand-contrast)] transition-colors hover:bg-[var(--accent-brand-hover)]"
          >
            <span>Abrir clientes</span>
            <KhromaChevron />
          </Link>
          <Link
            href="/painel/meus-leads"
            className="inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-subtle)]"
          >
            <span>Meus leads ({openLeadsCount})</span>
            <KhromaChevron className="text-[var(--text-muted)]" />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-5">
          <div className="text-xs font-medium text-[var(--text-muted)]">Clientes ativos</div>
          <div className="mt-2 text-3xl font-extrabold tabular-nums text-[var(--text-primary)]">
            {accountsCount}
          </div>
          <div className="mt-1 text-xs text-[var(--text-secondary)]">Contas sob sua gestão</div>
        </div>

        <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-5">
          <div className="text-xs font-medium text-[var(--text-muted)]">Ativos vinculados</div>
          <div className="mt-2 text-3xl font-extrabold tabular-nums text-[var(--text-primary)]">
            {activeAssetsCount}
          </div>
          <div className="mt-1 text-xs text-[var(--text-secondary)]">Equipamentos e serviços ativos</div>
        </div>

        <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-5">
          <div className="text-xs font-medium text-[var(--text-muted)]">Custo Khroma mensal</div>
          <div className="mt-2 text-3xl font-extrabold tabular-nums text-[var(--text-primary)]">
            {formatMoney(contractedTotal)}
          </div>
          <div className="mt-1 text-xs text-[var(--text-secondary)]">Previsão total contratada</div>
        </div>

        <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-5">
          <div className="text-xs font-medium text-[var(--text-muted)]">Faturamento ativo</div>
          <div className="mt-2 text-3xl font-extrabold tabular-nums text-[var(--accent-trust)]">
            {formatMoney(activeMonthlyTotal)}
          </div>
          <div className="mt-1 text-xs text-[var(--text-secondary)]">Licenças ligadas em cobrança</div>
        </div>
      </div>

      <QuickActionsGrid role="INTEGRADOR" />
    </div>
  );
}
