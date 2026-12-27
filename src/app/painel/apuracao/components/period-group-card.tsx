'use client';

import { formatMoney } from '@/lib/format';
import type { PeriodGroup } from '@/modules/distribution/domain/distribution-period-grouping-types';
import { SupplierGroupCard } from './supplier-group-card';

export function PeriodGroupCard({ periodGroup }: { readonly periodGroup: PeriodGroup }) {
  return (
    <section className="flex flex-col gap-3 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-subtle)] p-4">
      <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
        <h3 className="font-mono text-base font-semibold text-[var(--text-primary)]">
          Referência {periodGroup.period}
        </h3>
        <div className="flex flex-wrap gap-4 font-mono text-xs tabular-nums text-[var(--text-secondary)]">
          <span>Fornecedores: {formatMoney(periodGroup.suppliersTotal)}</span>
          <span>Gestores: {formatMoney(periodGroup.managersTotal)}</span>
          <span>SUPORTE: {formatMoney(periodGroup.supportTotal)}</span>
          <span className="font-semibold text-[var(--text-primary)]">Total: {formatMoney(periodGroup.totalAmount)}</span>
        </div>
      </header>

      <div className="flex flex-col gap-3">
        {periodGroup.groups.map((group) => (
          <SupplierGroupCard key={group.key} period={periodGroup.period} group={group} />
        ))}
      </div>
    </section>
  );
}
