'use client';

import { useActionState, useEffect, useState } from 'react';
import { dispatchToIntegratorAction } from '@/modules/equipment/server/custody-actions';
import { resolveActiveRequestCodes } from '@/modules/equipment/domain/request-link-rules';
import { matchesInventorySearch } from '@/modules/equipment/domain/request-search-rules';
import { TableSearchInput } from '@/app/painel/components/TableSearchInput';
import { initialCustodyActionState, type EquipmentItemDto, type IntegratorOptionDto } from '../types';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import { ReadyStockSerialRow } from './ReadyStockSerialRow';
import { PendingRequestsAlert } from './PendingRequestsAlert';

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
        <div className={`mb-4 rounded p-3 text-xs font-semibold ${state.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>{state.message}</div>
      )}
      <PendingRequestsAlert requests={integratorRequests} readyStock={readyStock} />

      {filteredStock.length === 0 ? (
        <div className="rounded border border-dashed border-[var(--color-border-subtle)] p-6 text-center text-xs text-[var(--color-text-muted)]">
          Nenhum equipamento disponível encontrado no estoque local.
        </div>
      ) : (
        <form action={formAction} className="flex flex-col gap-4">
          <input type="hidden" name="serialNumbers" value={selectedSerials.join(',')} />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="integratorOrgId" className="block text-xs font-semibold text-[var(--color-text-primary)] mb-1">Destinatário (Integrador Regional):</label>
              <select
                id="integratorOrgId" name="integratorOrgId" value={selectedIntegratorId}
                onChange={(event) => setSelectedIntegratorId(event.target.value)} required
                className="w-full rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-3 py-2 text-xs text-[var(--color-text-primary)]"
              >
                <option value="">Selecione o integrador credenciado...</option>
                {integrators.map((integrator) => (<option key={integrator.id} value={integrator.id}>{integrator.name}</option>))}
              </select>
            </div>
            <div className="flex items-end">
              <button type="submit" disabled={isPending || selectedSerials.length === 0} className="w-full rounded bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors">
                {isPending ? 'Despachando...' : `Despachar ${selectedSerials.length} Equipamento(s) p/ Integrador`}
              </button>
            </div>
          </div>
          <div className="max-h-48 overflow-y-auto divide-y divide-[var(--color-border-subtle)] border rounded p-2">
            {filteredStock.map((equipment) => (
              <ReadyStockSerialRow key={equipment.id} equipment={equipment} isChecked={selectedSerials.includes(equipment.serialNumber)} onToggle={toggleSerial} />
            ))}
          </div>
        </form>
      )}
    </section>
  );
}
