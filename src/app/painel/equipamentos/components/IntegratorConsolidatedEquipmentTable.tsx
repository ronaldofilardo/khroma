'use client';

import type { IntegratorConsolidatedEquipmentRowDto } from '@/modules/equipment/server/partner-consolidated-types';
import { Heading } from '@/design-system/typography/heading';

type Props = {
  readonly rows: readonly IntegratorConsolidatedEquipmentRowDto[];
  readonly onOpenStock: () => void;
};

const ACTION_BTN_CLASS =
  'rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-2.5 py-1 text-xs font-medium text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-brand)]';

export function IntegratorConsolidatedEquipmentTable({ rows, onOpenStock }: Props) {
  return (
    <section
      aria-labelledby="integrator-consolidated-equipments-heading"
      className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)]"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--color-border-subtle)] px-4 py-3">
        <Heading as="h2" variant="card" id="integrator-consolidated-equipments-heading">
          Equipamentos ({rows.length})
        </Heading>
        <span className="text-xs text-[var(--color-text-secondary)]">
          Estoque em mãos, em trânsito, pedidos pendentes e instalados em clientes
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] border-collapse">
          <thead>
            <tr className="border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] text-xs font-medium text-[var(--color-text-secondary)]">
              <th className="px-4 py-2.5 text-left">Produto</th>
              <th className="px-3 py-2.5 text-right">Em mãos</th>
              <th className="px-3 py-2.5 text-right">Em trânsito</th>
              <th className="px-3 py-2.5 text-right">Solicitado</th>
              <th className="px-3 py-2.5 text-right">Instalados</th>
              <th className="px-4 py-2.5 text-right">Encaminhamento</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.productId}
                className="border-b border-[var(--color-border-subtle)] last:border-b-0 text-xs transition-colors hover:bg-[var(--color-surface-subtle)]"
              >
                <td className="px-4 py-2.5 font-semibold text-[var(--color-text-primary)]">
                  {row.productCode} — {row.productName}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums font-semibold text-[var(--color-text-primary)]">
                  {row.onHandQuantity}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums text-[var(--color-text-primary)]">
                  {row.inTransitQuantity}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums text-[var(--color-text-primary)]">
                  {row.requestedQuantity}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums text-[var(--color-text-secondary)]">
                  {row.installedQuantity}
                </td>
                <td className="px-4 py-2.5 text-right">
                  <button type="button" onClick={onOpenStock} className={ACTION_BTN_CLASS}>
                    Ver séries
                  </button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-xs text-[var(--color-text-muted)]">
                  Nenhum equipamento encontrado para os filtros aplicados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
