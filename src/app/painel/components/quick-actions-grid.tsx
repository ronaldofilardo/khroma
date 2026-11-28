import Link from 'next/link';
import { Heading } from '@/design-system/typography/heading';

export function QuickActionsGrid() {
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] p-6">
      <Heading as="h2" variant="h3" className="mb-4">
        Ações Rápidas de Operação
      </Heading>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Link
          href="/painel/gestores"
          className="flex flex-col rounded border p-4 transition-colors hover:bg-[var(--color-surface-subtle)]"
        >
          <span className="font-semibold text-[var(--color-text-primary)]">+ Novo Gestor (Master)</span>
          <span className="mt-1 text-xs text-[var(--color-text-secondary)]">
            Cadastrar nova empresa parceira de gestão regional
          </span>
        </Link>

        <Link
          href="/painel/integradores"
          className="flex flex-col rounded border p-4 transition-colors hover:bg-[var(--color-surface-subtle)]"
        >
          <span className="font-semibold text-[var(--color-text-primary)]">+ Novo Integrador</span>
          <span className="mt-1 text-xs text-[var(--color-text-secondary)]">
            Cadastrar empresa integradora e vincular à carteira
          </span>
        </Link>

        <Link
          href="/painel/apuracao"
          className="flex flex-col rounded border p-4 transition-colors hover:bg-[var(--color-surface-subtle)]"
        >
          <span className="font-semibold text-[var(--color-text-primary)]">Apuração & Distribuição</span>
          <span className="mt-1 text-xs text-[var(--color-text-secondary)]">
            Gerar lotes, marcar pagamento e conciliar a base líquida
          </span>
        </Link>
      </div>
    </div>
  );
}
