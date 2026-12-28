'use client';

import type { ConsolidatedServiceRowDto } from '@/modules/equipment/server/consolidated-overview-types';
import { Heading } from '@/design-system/typography/heading';

type Props = {
  readonly rows: readonly ConsolidatedServiceRowDto[];
};

export function ConsolidatedServicesTable({ rows }: Props) {
  return (
    <section aria-labelledby="consolidated-services-heading" className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)]">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--color-border-subtle)] px-4 py-3">
        <Heading as="h2" variant="card" id="consolidated-services-heading">
          Serviços ({rows.length})
        </Heading>
        <span className="text-xs text-[var(--color-text-secondary)]">
          Licenças por status operacional em clientes
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[700px] border-collapse">
          <thead>
            <tr className="border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] text-xs font-medium text-[var(--color-text-secondary)]">
              <th className="px-4 py-2.5 text-left">Serviço</th>
              <th className="px-3 py-2.5 text-right">Ativo</th>
              <th className="px-3 py-2.5 text-right">Aguard. pagamento</th>
              <th className="px-3 py-2.5 text-right">Aguard. localização</th>
              <th className="px-3 py-2.5 text-right">Bloqueado</th>
              <th className="px-3 py-2.5 text-right">Desativado</th>
              <th className="px-4 py-2.5 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.productId} className="border-b border-[var(--color-border-subtle)] last:border-b-0 text-xs transition-colors hover:bg-[var(--color-surface-subtle)]">
                <td className="px-4 py-2.5 font-semibold text-[var(--color-text-primary)]">
                  {row.productCode} — {row.productName}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums font-semibold text-[var(--status-active-text)]">
                  {row.activeCount}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums text-[var(--color-text-primary)]">
                  {row.awaitingPaymentCount}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums text-[var(--color-text-primary)]">
                  {row.awaitingLocationCount}
                </td>
                <td className={`px-3 py-2.5 text-right tabular-nums ${row.blockedCount > 0 ? 'font-semibold text-[var(--status-danger-text)]' : 'text-[var(--color-text-secondary)]'}`}>
                  {row.blockedCount}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums text-[var(--color-text-secondary)]">
                  {row.deactivatedCount}
                </td>
                <td className="px-4 py-2.5 text-right tabular-nums font-semibold text-[var(--color-text-primary)]">
                  {row.totalCount}
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-xs text-[var(--color-text-muted)]">
                  Nenhum serviço encontrado para os filtros aplicados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
