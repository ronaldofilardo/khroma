'use client';

import { useMemo, useState } from 'react';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import type { DistributionRunDto } from '@/app/painel/apuracao/dto';
import { groupDistributionByPeriodAndSupplier } from '@/modules/distribution/domain/distribution-period-grouping';
import type { DistributionFilterKey } from '@/modules/distribution/domain/distribution-period-grouping-types';
import { GenerateForm } from './distribution-generate-form';
import { PeriodGroupCard } from './period-group-card';

const FILTERS: readonly { readonly key: DistributionFilterKey; readonly label: string }[] = [
  { key: 'todos', label: 'Todos' },
  { key: 'pendentes-nf', label: 'Pendentes de NF' },
  { key: 'nf-a-validar', label: 'NF a validar' },
  { key: 'prontos-pagar', label: 'Prontos para pagar' },
  { key: 'pagos', label: 'Pagos' },
];

export function DistributionSection({
  runs,
  orgNames = {},
}: {
  readonly runs: readonly DistributionRunDto[];
  readonly orgNames?: Readonly<Record<string, string>>;
}) {
  const [filter, setFilter] = useState<DistributionFilterKey>('todos');

  const periodGroups = useMemo(() => {
    const grouped = groupDistributionByPeriodAndSupplier(
      runs.map((run) => ({
        period: run.period,
        lines: run.lines.map((line) => ({
          id: line.id,
          actor: line.actor,
          role: line.role,
          actorCompanyId: line.actorCompanyId,
          companyName: line.companyName,
          actorOrgId: line.actorOrgId,
          orgName: line.actorOrgId ? (orgNames[line.actorOrgId] ?? null) : null,
          productCode: run.productCode,
          productName: run.productName,
          sharePercent: line.sharePercent,
          amount: line.amount,
          status: line.status,
          invoiceId: line.invoiceId,
          invoiceNumber: line.invoiceNumber,
          invoiceAmount: line.invoiceAmount,
          invoiceStatus: line.invoiceStatus,
          description: line.description,
        })),
      })),
    );
    if (filter === 'todos') return grouped;
    return grouped
      .map((periodGroup) => ({
        ...periodGroup,
        groups: periodGroup.groups.filter((grp) => grp.stage === filter),
      }))
      .filter((periodGroup) => periodGroup.groups.length > 0);
  }, [runs, orgNames, filter]);

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] p-[var(--space-5)]">
      <Heading as="h2" variant="h3" className="mb-1">
        Fechamento por Referência e Fornecedor
      </Heading>
      <Text tone="secondary" className="mb-4">
        Agrupado por período e empresa/fornecedor com todos os equipamentos e serviços associados.
      </Text>

      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filtro por status da NF e pagamento">
        {FILTERS.map((entry) => (
          <button
            key={entry.key}
            type="button"
            onClick={() => setFilter(entry.key)}
            aria-pressed={filter === entry.key}
            className={
              filter === entry.key
                ? 'rounded-[var(--radius-sm)] bg-[var(--accent-brand)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-brand-contrast)]'
                : 'rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-card)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
            }
          >
            {entry.label}
          </button>
        ))}
      </div>

      <div className="mb-5 flex flex-col gap-4">
        {periodGroups.length === 0 ? (
          <Text tone="muted">Nenhum repasse encontrado para este filtro.</Text>
        ) : (
          periodGroups.map((periodGroup) => <PeriodGroupCard key={periodGroup.period} periodGroup={periodGroup} />)
        )}
      </div>

      <GenerateForm />
    </div>
  );
}
