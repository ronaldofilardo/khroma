'use client';

import { useState } from 'react';
import { resolveActiveRequestCodes } from '@/modules/equipment/domain/request-link-rules';
import { matchesInventorySearch } from '@/modules/equipment/domain/request-search-rules';
import { EquipmentTimelineButton } from '@/app/painel/components/EquipmentTimelineButton';
import { RequestCodeBadge } from '@/app/painel/components/RequestCodeBadge';
import { TableSearchInput } from '@/app/painel/components/TableSearchInput';
import { StatusBadge } from '@/app/painel/distribuicao/components/StatusBadge';
import type { EquipmentItemDto } from '../types';

const INSTALLED_CARD_STATUSES = new Set(['INSTALADO', 'RMA_DEFEITO', 'BAIXADO']);

export function IntegratorInstalledCard({ equipmentList }: { readonly equipmentList: readonly EquipmentItemDto[] }) {
  const [searchQuery, setSearchQuery] = useState('');
  const installedEquipments = equipmentList
    .filter((equipment) => INSTALLED_CARD_STATUSES.has(equipment.status))
    .map((equipment) => ({ equipment, ...resolveActiveRequestCodes(equipment.status, equipment.fulfillments) }))
    .filter((entry) => matchesInventorySearch({ ...entry.equipment, activeRequestCode: entry.activeRequestCode }, searchQuery));

  return (
    <section className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6 shadow-sm">
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-[var(--color-text-primary)]">
            3. Equipamentos Instalados & Ativos em Clientes
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Equipamentos vinculados a condomínios e contas de clientes da sua carteira.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <TableSearchInput
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Buscar S/N, ID do Pedido ou cliente..."
            label="Buscar equipamentos instalados por S/N ou ID do Pedido"
          />
          <span className="rounded bg-[var(--status-info-surface)] border border-[var(--status-info-border)] px-3 py-1 text-xs font-bold text-[var(--status-info-text)]">
            {installedEquipments.length} Equipamento(s) em Operação
          </span>
        </div>
      </div>

      {installedEquipments.length === 0 ? (
        <div className="rounded border border-dashed border-[var(--color-border-subtle)] p-6 text-center text-xs text-[var(--color-text-muted)]">
          Nenhum equipamento instalado encontrado para os critérios atuais.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--color-border-subtle)] text-[var(--color-text-secondary)]">
              <tr>
                <th className="py-2 font-medium">S/N</th>
                <th className="py-2 font-medium">Modelo</th>
                <th className="py-2 font-medium">ID do Pedido</th>
                <th className="py-2 font-medium">Status</th>
                <th className="py-2 font-medium">Cliente Vinculado</th>
                <th className="py-2 font-medium">Lote Original</th>
                <th className="py-2 font-medium text-right">Ciclo de Comodato</th>
                <th className="py-2 font-medium text-right">Histórico</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border-subtle)]">
              {installedEquipments.map(({ equipment, activeRequestCode }) => (
                <tr key={equipment.id} className="hover:bg-[var(--color-surface-subtle)]">
                  <td className="py-3 font-mono font-bold text-[var(--color-text-primary)]">{equipment.serialNumber}</td>
                  <td className="py-3 font-semibold text-[var(--color-text-primary)]">{equipment.product.code} — {equipment.product.name}</td>
                  <td className="py-3"><RequestCodeBadge code={activeRequestCode} /></td>
                  <td className="py-3"><StatusBadge status={equipment.status} /></td>
                  <td className="py-3 text-[var(--color-text-primary)] font-medium">{equipment.currentConsumerAccount?.name ?? 'Conta Cliente'}</td>
                  <td className="py-3 font-mono text-[var(--color-text-secondary)]">{equipment.batch?.code ?? '—'}</td>
                  <td className="py-3 text-right text-[var(--color-text-secondary)]">Mês {equipment.comodatoMonthsElapsed} de {equipment.comodatoMonthsTotal}</td>
                  <td className="py-3 text-right"><EquipmentTimelineButton serialNumber={equipment.serialNumber} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
