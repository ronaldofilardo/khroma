'use client';

import { useState } from 'react';
import { resolveActiveRequestCodes } from '@/modules/equipment/domain/request-link-rules';
import { matchesInventorySearch } from '@/modules/equipment/domain/request-search-rules';
import { TableSearchInput } from '@/app/painel/components/TableSearchInput';
import type { StockInventoryItemDto } from '../types';
import { CentralInventoryRow } from './CentralInventoryRow';

export function CentralInventoryTable({ inventory }: { readonly inventory: readonly StockInventoryItemDto[] }) {
  const [searchQuery, setSearchQuery] = useState('');
  const filteredInventory = inventory
    .map((record) => ({ record, ...resolveActiveRequestCodes(record.status, record.fulfillments) }))
    .filter((entry) => matchesInventorySearch({
      ...entry.record,
      activeRequestCode: entry.activeRequestCode,
      originRequestCode: entry.originRequestCode,
    }, searchQuery));

  return (
    <section className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6 shadow-sm">
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-[var(--color-text-primary)]">
            3. Rastreabilidade Global de Números de Série
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Inventário consolidado de todos os equipamentos Khroma em estoque central, distribuição e campo.
          </p>
        </div>
        <TableSearchInput
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Buscar S/N, ID do Pedido, lote ou parceiro..."
          label="Buscar inventário global por S/N ou ID do Pedido"
        />
      </div>

      {filteredInventory.length === 0 ? (
        <div className="rounded border border-dashed border-[var(--color-border-subtle)] p-6 text-center text-xs text-[var(--color-text-muted)]">
          {inventory.length === 0 ? 'Nenhum equipamento cadastrado no inventário físico.' : 'Nenhum equipamento encontrado para o filtro informado.'}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--color-border-subtle)] text-[var(--color-text-secondary)]">
              <tr>
                <th className="py-2 font-medium">S/N & Produto</th>
                <th className="py-2 font-medium">Lote</th>
                <th className="py-2 font-medium">ID do Pedido</th>
                <th className="py-2 font-medium">Status de Custódia</th>
                <th className="py-2 font-medium">Distribuidor</th>
                <th className="py-2 font-medium">Integrador</th>
                <th className="py-2 font-medium">Consumidor</th>
                <th className="py-2 font-medium">Comodato</th>
                <th className="py-2 font-medium text-right">Histórico</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border-subtle)]">
              {filteredInventory.map(({ record, activeRequestCode, originRequestCode }) => (
                <CentralInventoryRow
                  key={record.id}
                  record={record}
                  activeRequestCode={activeRequestCode}
                  originRequestCode={originRequestCode}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
