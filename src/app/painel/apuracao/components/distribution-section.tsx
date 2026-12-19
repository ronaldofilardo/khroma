'use client';

import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import type { DistributionRunDto } from '@/app/painel/apuracao/dto';
import { GenerateForm } from './distribution-generate-form';
import { RunCard } from './distribution-run-card';

/** Apuração e conciliação do SUPORTE (§6.7, Q-12). */
export function DistributionSection({ runs }: { readonly runs: readonly DistributionRunDto[] }) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] p-[var(--space-5)]">
      <Heading as="h2" variant="h3" className="mb-1">
        Apuração e Distribuição de Receitas
      </Heading>
      <Text tone="secondary" className="mb-4">
        Um lote por produto e período, com linha por ator (SUPORTE, Fornecedor e Gestor da carteira
        regional). O integrador não é ator: a margem que ele cobra é receita dele. Pagamento é
        marcação manual do SUPORTE e a conciliação confere o lote contra os fechamentos.
      </Text>

      <div className="mb-5 flex flex-col gap-3">
        {runs.length === 0 ? (
          <Text tone="muted">Nenhum lote de distribuição gerado ainda.</Text>
        ) : (
          runs.map((run) => <RunCard key={run.id} run={run} />)
        )}
      </div>

      <GenerateForm />
    </div>
  );
}
