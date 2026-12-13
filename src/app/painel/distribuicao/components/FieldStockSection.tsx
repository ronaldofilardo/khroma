'use client';

import { useActionState, useState } from 'react';
import { returnEquipmentAction } from '@/modules/equipment/server/custody-actions';
import { resolveActiveRequestCodes } from '@/modules/equipment/domain/request-link-rules';
import { matchesInventorySearch } from '@/modules/equipment/domain/request-search-rules';
import { TableSearchInput } from '@/app/painel/components/TableSearchInput';
import { initialCustodyActionState, type EquipmentItemDto } from '../types';
import { DISTRIBUTOR_FIELD_STATUSES } from '../distributor-view-counts';
import { FieldStockRow } from './FieldStockRow';

export function FieldStockSection({ equipmentList }: { readonly equipmentList: readonly EquipmentItemDto[] }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [state, formAction, isPending] = useActionState(returnEquipmentAction, initialCustodyActionState);
  const fieldEquipment = equipmentList
    .filter((equipment) => DISTRIBUTOR_FIELD_STATUSES.includes(equipment.status))
    .filter((equipment) => {
      const codes = resolveActiveRequestCodes(equipment.status, equipment.fulfillments);
      return matchesInventorySearch({ ...equipment, ...codes }, searchQuery);
    });

  return (
    <section className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6 shadow-sm">
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-[var(--color-text-primary)]">
            3. Rastreabilidade em Campo & Devoluções (Logística Reversa)
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Equipamentos consignados ou instalados. A devolução encerra imediatamente a cobrança do comodato e das soluções vinculadas.
          </p>
        </div>
        <TableSearchInput value={searchQuery} onChange={setSearchQuery} placeholder="Buscar S/N, ID do Pedido ou integrador..." label="Buscar equipamentos em campo por S/N ou ID do Pedido" />
      </div>

      {state.message && (
        <div className={`mb-4 rounded p-3 text-xs font-semibold ${state.ok ? 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]' : 'bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]'}`}>
          {state.message}
        </div>
      )}

      {fieldEquipment.length === 0 ? (
        <div className="rounded border border-dashed border-[var(--color-border-subtle)] p-6 text-center text-xs text-[var(--color-text-muted)]">
          Nenhum equipamento em trânsito com integrador ou instalado em campo para este filtro.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--color-border-subtle)] text-[var(--color-text-secondary)]">
              <tr>
                <th className="py-2 font-medium">S/N</th>
                <th className="py-2 font-medium">Modelo</th>
                <th className="py-2 font-medium">ID do Pedido</th>
                <th className="py-2 font-medium">Status Atual</th>
                <th className="py-2 font-medium">Integrador / Conta</th>
                <th className="py-2 font-medium">Comodato</th>
                <th className="py-2 font-medium text-right">Ação de Retorno</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border-subtle)]">
              {fieldEquipment.map((equipment) => (
                <FieldStockRow key={equipment.id} equipment={equipment} isPending={isPending} formAction={formAction} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
