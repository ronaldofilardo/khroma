'use client';

import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { ResolveModalTarget } from '@/app/painel/distribuicao/components/ResolveRequestModal';
import { RequestTableRow } from '@/app/painel/distribuicao/components/RequestTableRow';
import type { StockInventoryItemDto } from '../stock-types';

type TableProps = {
  readonly pendingRequests: readonly EquipmentRequestDto[];
  readonly inventory: readonly StockInventoryItemDto[];
  readonly onFulfill: (req: EquipmentRequestDto) => void;
  readonly onSelect: (target: ResolveModalTarget) => void;
};

export function SuporteRequestsTable({ pendingRequests, inventory, onFulfill, onSelect }: TableProps) {
  if (pendingRequests.length === 0) {
    return (
      <div className="rounded border border-dashed border-[var(--color-border-subtle)] p-6 text-center text-xs text-[var(--color-text-muted)]">
        Nenhuma solicitação pendente de análise no Suporte Central.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead className="border-b border-[var(--color-border-subtle)] text-[var(--color-text-secondary)]">
          <tr>
            <th className="py-2 font-medium">ID do Pedido</th>
            <th className="py-2 font-medium">Data</th>
            <th className="py-2 font-medium">Solicitante</th>
            <th className="py-2 font-medium">Produto</th>
            <th className="py-2 font-medium">Qtd</th>
            <th className="py-2 font-medium">Notas do Pedido</th>
            <th className="py-2 font-medium text-right">Ação</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--color-border-subtle)]">
          {pendingRequests.map((requestRecord) => {
            const matchingStockCount = inventory.filter(
              (stockRecord) =>
                stockRecord.status === 'EM_ESTOQUE' &&
                !stockRecord.parentInventoryId &&
                stockRecord.product.id === requestRecord.product.id,
            ).length;
            return (
              <RequestTableRow
                key={requestRecord.id}
                requestRecord={requestRecord}
                matchingStockCount={matchingStockCount}
                onFulfill={onFulfill}
                onSelect={onSelect}
              />
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
