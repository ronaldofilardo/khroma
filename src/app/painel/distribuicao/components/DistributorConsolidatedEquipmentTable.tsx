'use client';

import type { DistributorConsolidatedEquipmentRowDto } from '@/modules/equipment/server/partner-consolidated-types';
import { Heading } from '@/design-system/typography/heading';

type Props = {
  readonly rows: readonly DistributorConsolidatedEquipmentRowDto[];
  readonly onOpenSent: () => void;
  readonly onOpenReceived: () => void;
  readonly onOpenStock: () => void;
};

const ACTION_BTN_CLASS =
  'rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-2.5 py-1 text-xs font-medium text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-brand)]';

export function DistributorConsolidatedEquipmentTable({
  rows,
  onOpenSent,
  onOpenReceived,
  onOpenStock,
}: Props) {
  return (
    <section
      aria-labelledby="distributor-consolidated-equipments-heading"
      className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)]"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--color-border-subtle)] px-4 py-3">
        <Heading as="h2" variant="card" id="distributor-consolidated-equipments-heading">
          Equipamentos ({rows.length})
        </Heading>
        <span className="text-xs text-[var(--color-text-secondary)]">
          Estoque disponível, em trânsito, demanda da carteira e pedidos ao Suporte
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[780px] border-collapse">
          <thead>
            <tr className="border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] text-xs font-medium text-[var(--color-text-secondary)]">
              <th className="px-4 py-2.5 text-left">Produto</th>
              <th className="px-3 py-2.5 text-right">Estoque atual</th>
              <th className="px-3 py-2.5 text-right">Em trânsito</th>
              <th className="px-3 py-2.5 text-right">Demanda integradores</th>
              <th className="px-3 py-2.5 text-right">Solicitado ao Suporte</th>
              <th className="px-3 py-2.5 text-right">Falta</th>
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
                  {row.currentStockQuantity}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums text-[var(--color-text-primary)]">
                  {row.inTransitQuantity}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums text-[var(--color-text-primary)]">
                  {row.integratorDemandQuantity}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums text-[var(--color-text-primary)]">
                  {row.requestedToSuporteQuantity}
                </td>
                <td
                  className={`px-3 py-2.5 text-right tabular-nums ${
                    row.shortageQuantity > 0 ? 'font-bold text-[var(--status-danger-text)]' : 'text-[var(--color-text-secondary)]'
                  }`}
                >
                  {row.shortageQuantity}
                </td>
                <td className="px-4 py-2.5">
                  <div className="flex justify-end gap-1.5">
                    <button type="button" onClick={onOpenSent} className={ACTION_BTN_CLASS}>Pedir</button>
                    <button type="button" onClick={onOpenReceived} className={ACTION_BTN_CLASS}>Atender</button>
                    <button type="button" onClick={onOpenStock} className={ACTION_BTN_CLASS}>Séries</button>
                  </div>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-xs text-[var(--color-text-muted)]">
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
