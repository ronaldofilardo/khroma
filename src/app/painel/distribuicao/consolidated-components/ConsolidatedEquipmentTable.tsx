'use client';

import type { ConsolidatedEquipmentRowDto } from '@/modules/equipment/server/consolidated-overview-types';
import { Heading } from '@/design-system/typography/heading';

type Props = {
  readonly rows: readonly ConsolidatedEquipmentRowDto[];
  readonly onOpenDemand: () => void;
  readonly onOpenDispatch: () => void;
  readonly onOpenStock: () => void;
};

const ACTION_BTN_CLASS =
  'rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-2.5 py-1 text-xs font-medium text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-brand)]';

export function ConsolidatedEquipmentTable({ rows, onOpenDemand, onOpenDispatch, onOpenStock }: Props) {
  return (
    <section aria-labelledby="consolidated-equipments-heading" className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)]">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--color-border-subtle)] px-4 py-3">
        <Heading as="h2" variant="card" id="consolidated-equipments-heading">
          Equipamentos ({rows.length})
        </Heading>
        <span className="text-xs text-[var(--color-text-secondary)]">
          Estoque central, demanda pendente e pedidos em fornecedor
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[780px] border-collapse">
          <thead>
            <tr className="border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] text-xs font-medium text-[var(--color-text-secondary)]">
              <th className="px-4 py-2.5 text-left">Produto</th>
              <th className="px-3 py-2.5 text-right">Estoque atual</th>
              <th className="px-3 py-2.5 text-right">Demanda</th>
              <th className="px-3 py-2.5 text-right">Solicitado</th>
              <th className="px-3 py-2.5 text-right">Falta</th>
              <th className="px-3 py-2.5 text-right">Previsão gestores</th>
              <th className="px-4 py-2.5 text-right">Encaminhamento</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.productId} className="border-b border-[var(--color-border-subtle)] last:border-b-0 text-xs transition-colors hover:bg-[var(--color-surface-subtle)]">
                <td className="px-4 py-2.5">
                  <div className="font-semibold text-[var(--color-text-primary)]">
                    {row.productCode} — {row.productName}
                  </div>
                  <div className="text-xs text-[var(--color-text-muted)]">
                    {row.supplierName ?? 'Sem fornecedor vinculado'}
                  </div>
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums">
                  <div className="font-semibold text-[var(--color-text-primary)]">{row.currentStockQuantity}</div>
                  <div className="text-xs text-[var(--color-text-muted)]">
                    {row.availableQuantity} livre, {row.reservedQuantity} res.
                  </div>
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums text-[var(--color-text-primary)]">
                  {row.demandQuantity}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums">
                  <div className="text-[var(--color-text-primary)]">{row.incomingQuantity} env.</div>
                  {row.draftPoQuantity > 0 && (
                    <div className="text-xs text-[var(--color-text-muted)]">{row.draftPoQuantity} rasc.</div>
                  )}
                </td>
                <td className={`px-3 py-2.5 text-right tabular-nums ${row.shortageQuantity > 0 ? 'font-bold text-[var(--status-danger-text)]' : 'text-[var(--color-text-secondary)]'}`}>
                  {row.shortageQuantity}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums text-[var(--color-text-secondary)]">
                  {row.managerForecastQuantity}
                </td>
                <td className="px-4 py-2.5">
                  <div className="flex justify-end gap-1.5">
                    <button type="button" onClick={onOpenDemand} className={ACTION_BTN_CLASS}>Comprar</button>
                    <button type="button" onClick={onOpenDispatch} className={ACTION_BTN_CLASS}>Expedir</button>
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
