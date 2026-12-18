import Link from 'next/link';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { KhromaChevron } from '@/design-system/primitives/khroma-chevron';

export type FuncionarioOverviewProps = {
  readonly accountsCount: number;
  readonly activeAssetsCount: number;
  readonly pendingAssetsCount: number;
};

/** Visão inicial do Funcionário técnico: foco operacional sem exposição comercial/margem. */
export function FuncionarioOverview({
  accountsCount,
  activeAssetsCount,
  pendingAssetsCount,
}: FuncionarioOverviewProps) {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Heading as="h1" variant="h2">
            Painel técnico de operação
          </Heading>
          <Text tone="secondary" className="mt-1">
            Acompanhe as contas de clientes e o estado dos equipamentos e serviços vinculados.
          </Text>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/painel/consumidores"
            className="inline-flex items-center gap-2 rounded-[var(--radius-md)] bg-[var(--accent-brand)] px-4 py-2 text-xs font-semibold text-[var(--accent-brand-contrast)] transition-colors hover:bg-[var(--accent-brand-hover)]"
          >
            <span>Consultar clientes</span>
            <KhromaChevron />
          </Link>
          <Link
            href="/painel/financeiro"
            className="inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-subtle)]"
          >
            <span>Financeiro</span>
            <KhromaChevron className="text-[var(--text-muted)]" />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-5">
          <div className="text-xs font-medium text-[var(--text-muted)]">Clientes na carteira</div>
          <div className="mt-2 text-3xl font-extrabold tabular-nums text-[var(--text-primary)]">
            {accountsCount}
          </div>
          <div className="mt-1 text-xs text-[var(--text-secondary)]">Organizações atendidas</div>
        </div>

        <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-5">
          <div className="text-xs font-medium text-[var(--text-muted)]">Ativos ligados</div>
          <div className="mt-2 text-3xl font-extrabold tabular-nums text-[var(--status-active-text)]">
            {activeAssetsCount}
          </div>
          <div className="mt-1 text-xs text-[var(--text-secondary)]">Em operação ativa</div>
        </div>

        <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-5">
          <div className="text-xs font-medium text-[var(--text-muted)]">Aguardando ativação</div>
          <div className="mt-2 text-3xl font-extrabold tabular-nums text-[var(--text-primary)]">
            {pendingAssetsCount}
          </div>
          <div className="mt-1 text-xs text-[var(--text-secondary)]">Itens pendentes ou desligados</div>
        </div>
      </div>
    </div>
  );
}
