'use client';

import { resolveActiveRequestCodes } from '@/modules/equipment/domain/request-link-rules';
import { matchesInventorySearch } from '@/modules/equipment/domain/request-search-rules';
import { TableSearchInput } from '@/app/painel/components/TableSearchInput';
import type { EquipmentItemDto } from '../types';
import { groupIntegratorStock } from '../group-integrator-stock';
import { IntegratorStockGroupRow } from './IntegratorStockGroupRow';

type StockCardProps = {
  readonly equipmentList: readonly EquipmentItemDto[];
  readonly searchQuery: string;
  readonly onSearchChange: (value: string) => void;
  readonly onNavigateToRequest: (code: string) => void;
  readonly onOpenModal?: () => void;
};

export function IntegratorStockCard({
  equipmentList,
  searchQuery,
  onSearchChange,
  onNavigateToRequest,
  onOpenModal,
}: StockCardProps) {
  const stockEquipments = equipmentList
    .filter((equipment) => equipment.status === 'CONSIGNADO_INTEGRADOR')
    .map((equipment) => ({ equipment, ...resolveActiveRequestCodes(equipment.status, equipment.fulfillments) }))
    .filter((entry) => matchesInventorySearch({ ...entry.equipment, activeRequestCode: entry.activeRequestCode }, searchQuery));
  const groupedStock = groupIntegratorStock(stockEquipments);

  return (
    <section className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6 shadow-sm">
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-[var(--color-text-primary)]">
            2. Estoque Consignado Disponível (Em Mãos)
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Equipamentos recebidos sob sua posse prontos para instalação e ativação em clientes.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <TableSearchInput
            value={searchQuery}
            onChange={onSearchChange}
            placeholder="Buscar S/N, ID do Pedido ou modelo..."
            label="Buscar estoque consignado por S/N ou ID do Pedido"
          />
          <span className="rounded bg-[var(--status-active-surface)] border border-[var(--status-active-border)] px-3 py-1 text-xs font-bold text-[var(--status-active-text)]">
            {stockEquipments.length} Equipamento(s) Disponível(is)
          </span>
          {onOpenModal && (
            <button
              type="button"
              onClick={onOpenModal}
              className="rounded bg-[var(--accent-brand)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)] transition-colors"
            >
              + Solicitar Equipamentos / Kit
            </button>
          )}
        </div>
      </div>

      {stockEquipments.length === 0 ? (
        <div className="rounded border border-dashed border-[var(--color-border-subtle)] p-6 text-center text-xs text-[var(--color-text-muted)]">
          Nenhum equipamento disponível encontrado no estoque consignado.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--color-border-subtle)] text-[var(--color-text-secondary)]">
              <tr>
                <th className="py-2 font-medium">Número de Série (S/N)</th>
                <th className="py-2 font-medium">Modelo de Hardware</th>
                <th className="py-2 font-medium">ID do Pedido</th>
                <th className="py-2 font-medium">Lote / Remessa</th>
                <th className="py-2 font-medium">Distribuidor Fornecedor</th>
                <th className="py-2 font-medium text-right">Status para Habilitação</th>
                <th className="py-2 font-medium text-right">Histórico</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border-subtle)]">
              {groupedStock.map((group) => (
                <IntegratorStockGroupRow
                  key={group.productId}
                  group={group}
                  onNavigateToRequest={onNavigateToRequest}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
