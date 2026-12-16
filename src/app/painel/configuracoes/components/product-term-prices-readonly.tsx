'use client';

import { formatMoney } from '@/lib/format';
import type { TermPricesMap } from '@/modules/catalog/domain/contract-term-rules';

const TERMS = [
  { months: 24 as const, label: '24 meses' },
  { months: 36 as const, label: '36 meses' },
  { months: 48 as const, label: '48 meses' },
] as const;

/** Exibição somente leitura dos valores mensais vigentes do comodato (24/36/48m). */
export function ProductTermPricesReadonly({
  pricesByTerm,
}: {
  readonly pricesByTerm?: TermPricesMap;
}) {
  return (
    <div className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
        <span className="font-bold text-sm text-[var(--color-text-primary)]">
          Valores Mensais de Comodato (Somente Visualização)
        </span>
        <span className="rounded bg-[var(--color-surface)] border border-[var(--color-border-subtle)] px-2 py-0.5 text-[10px] font-semibold text-[var(--color-text-secondary)]">
          Edição via &quot;Alterar Comodato&quot;
        </span>
      </div>
      <p className="text-[11px] text-[var(--color-text-secondary)] mb-2.5">
        Os valores de 24x, 36x e 48x são versionados globalmente. Para corrigir valores, utilize o botão &quot;Alterar Comodato&quot; na aba Produtos &amp; Serviços.
      </p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {TERMS.map((term) => {
          const amount = pricesByTerm?.[term.months];
          return (
            <div
              key={term.months}
              className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3 py-2 flex items-center justify-between"
            >
              <span className="font-semibold text-[var(--color-text-secondary)]">{term.label}</span>
              <span className="font-mono font-bold text-[var(--color-text-primary)]">
                {amount != null ? formatMoney(amount) : 'Não definido'}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
