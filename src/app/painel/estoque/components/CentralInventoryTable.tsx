import { StockStatusBadge } from './StockStatusBadge';
import type { StockInventoryItemDto } from '../types';

export function CentralInventoryTable({ inventory }: { readonly inventory: readonly StockInventoryItemDto[] }) {
  return (
    <section className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6 shadow-sm">
      <div className="mb-4">
        <h2 className="text-base font-bold text-[var(--color-text-primary)]">
          3. Rastreabilidade Global de Números de Série
        </h2>
        <p className="text-xs text-[var(--color-text-secondary)]">
          Inventário consolidado de todos os equipamentos Khroma em estoque central, distribuição e campo.
        </p>
      </div>

      {inventory.length === 0 ? (
        <div className="rounded border border-dashed border-[var(--color-border-subtle)] p-6 text-center text-xs text-[var(--color-text-muted)]">
          Nenhum equipamento cadastrado no inventário físico.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--color-border-subtle)] text-[var(--color-text-secondary)]">
              <tr>
                <th className="py-2 font-medium">S/N & Produto</th>
                <th className="py-2 font-medium">Lote</th>
                <th className="py-2 font-medium">Status de Custódia</th>
                <th className="py-2 font-medium">Distribuidor</th>
                <th className="py-2 font-medium">Integrador</th>
                <th className="py-2 font-medium">Consumidor</th>
                <th className="py-2 font-medium">Comodato</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border-subtle)]">
              {inventory.map((record) => (
                <tr key={record.id} className="hover:bg-[var(--color-surface-subtle)]">
                  <td className="py-3 font-mono font-bold text-[var(--color-text-primary)]">
                    {record.serialNumber}
                    <div className="font-sans text-[11px] font-normal text-[var(--color-text-secondary)]">{record.product.code} — {record.product.name}</div>
                  </td>
                  <td className="py-3 font-mono text-[var(--color-text-secondary)]">{record.batch?.code ?? '—'}</td>
                  <td className="py-3"><StockStatusBadge status={record.status} /></td>
                  <td className="py-3 text-[var(--color-text-primary)]">{record.distributorOrg?.name ?? '—'}</td>
                  <td className="py-3 text-[var(--color-text-primary)]">{record.assignedOrg?.name ?? '—'}</td>
                  <td className="py-3 text-[var(--color-text-primary)]">{record.currentConsumerAccount?.name ?? '—'}</td>
                  <td className="py-3 text-[var(--color-text-secondary)]">{record.comodatoMonthsElapsed} / {record.comodatoMonthsTotal}m</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
