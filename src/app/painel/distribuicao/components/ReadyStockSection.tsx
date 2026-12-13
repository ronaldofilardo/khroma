'use client';

import { useActionState, useEffect, useState } from 'react';
import { dispatchToIntegratorAction } from '@/modules/equipment/server/custody-actions';
import { resolveActiveRequestCodes } from '@/modules/equipment/domain/request-link-rules';
import { matchesInventorySearch } from '@/modules/equipment/domain/request-search-rules';
import { TableSearchInput } from '@/app/painel/components/TableSearchInput';
import { initialCustodyActionState, type EquipmentItemDto, type IntegratorOptionDto } from '../types';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import { PendingRequestsAlert } from './PendingRequestsAlert';
import { ReadyStockDispatchForm } from './ReadyStockDispatchForm';

type SectionProps = {
  readonly equipmentList: readonly EquipmentItemDto[];
  readonly integrators: readonly IntegratorOptionDto[];
  readonly pendingRequests?: readonly EquipmentRequestDto[];
};

export function ReadyStockSection({ equipmentList, integrators, pendingRequests = [] }: SectionProps) {
  const readyStock = equipmentList.filter((equipment) => equipment.status === 'ESTOQUE_GESTOR');
  const [selectedSerials, setSelectedSerials] = useState<readonly string[]>([]);
  const [selectedIntegratorId, setSelectedIntegratorId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [state, formAction, isPending] = useActionState(dispatchToIntegratorAction, initialCustodyActionState);

  useEffect(() => {
    if (state.ok) setSelectedSerials([]);
  }, [state]);

  const toggleSerial = (targetSerial: string) => {
    setSelectedSerials((prev) =>
      prev.includes(targetSerial) ? prev.filter((entry) => entry !== targetSerial) : [...prev, targetSerial],
    );
  };

  const integratorRequests = pendingRequests.filter((req) => req.requesterOrg?.id === selectedIntegratorId);
  const filteredStock = readyStock.filter((equipment) => {
    const codes = resolveActiveRequestCodes(equipment.status, equipment.fulfillments);
    return matchesInventorySearch({ ...equipment, ...codes }, searchQuery);
  });

  return (
    <section className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6 shadow-sm">
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-[var(--color-text-primary)]">2. Estoque Disponível & Despacho para Integradores</h2>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Equipamentos sob sua custódia física prontos para envio. Ao despachar, o item entra &quot;Em Trânsito&quot; até o integrador dar entrada.
          </p>
        </div>
        <TableSearchInput value={searchQuery} onChange={setSearchQuery} placeholder="Buscar S/N, ID do Pedido ou modelo..." label="Buscar estoque do distribuidor por S/N ou ID do Pedido" />
      </div>

      {state.message && (
        <div className={`mb-4 rounded p-3 text-xs font-semibold ${state.ok ? 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]' : 'bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]'}`}>{state.message}</div>
      )}
      <PendingRequestsAlert requests={integratorRequests} readyStock={readyStock} />

      {filteredStock.length === 0 ? (
        <div className="rounded border border-dashed border-[var(--color-border-subtle)] p-6 text-center text-xs text-[var(--color-text-muted)]">
          Nenhum equipamento disponível encontrado no estoque local.
        </div>
      ) : (
        <ReadyStockDispatchForm
          formAction={formAction}
          isPending={isPending}
          selectedSerials={selectedSerials}
          selectedIntegratorId={selectedIntegratorId}
          onSelectIntegrator={setSelectedIntegratorId}
          integrators={integrators}
          filteredStock={filteredStock}
          onToggleSerial={toggleSerial}
        />
      )}
    </section>
  );
}
