'use client';

import { useActionState } from 'react';
import { returnEquipmentAction } from '@/modules/equipment/server/custody-actions';
import { StatusBadge } from './StatusBadge';
import { initialCustodyActionState, type EquipmentItemDto } from '../types';

export function FieldStockSection({ equipmentList }: { readonly equipmentList: readonly EquipmentItemDto[] }) {
  const fieldEquipment = equipmentList.filter((equipment) =>
    ['EM_TRANSITO_INTEGRADOR', 'CONSIGNADO_INTEGRADOR', 'INSTALADO'].includes(equipment.status),
  );
  const [state, formAction, isPending] = useActionState(returnEquipmentAction, initialCustodyActionState);

  return (
    <section className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6 shadow-sm">
      <div className="mb-4">
        <h2 className="text-base font-bold text-[var(--color-text-primary)]">
          3. Rastreabilidade em Campo & Devoluções (Logística Reversa)
        </h2>
        <p className="text-xs text-[var(--color-text-secondary)]">
          Equipamentos consignados ou instalados. A devolução encerra imediatamente a cobrança do comodato e das soluções vinculadas.
        </p>
      </div>

      {state.message && (
        <div className={`mb-4 rounded p-3 text-xs font-semibold ${state.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>
          {state.message}
        </div>
      )}

      {fieldEquipment.length === 0 ? (
        <div className="rounded border border-dashed border-[var(--color-border-subtle)] p-6 text-center text-xs text-[var(--color-text-muted)]">
          Nenhum equipamento em trânsito com integrador ou instalado em campo.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--color-border-subtle)] text-[var(--color-text-secondary)]">
              <tr>
                <th className="py-2 font-medium">S/N</th>
                <th className="py-2 font-medium">Modelo</th>
                <th className="py-2 font-medium">Status Atual</th>
                <th className="py-2 font-medium">Integrador / Conta</th>
                <th className="py-2 font-medium">Comodato</th>
                <th className="py-2 font-medium text-right">Ação de Retorno</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border-subtle)]">
              {fieldEquipment.map((equipment) => (
                <tr key={equipment.id} className="hover:bg-[var(--color-surface-subtle)]">
                  <td className="py-3 font-mono font-bold text-[var(--color-text-primary)]">{equipment.serialNumber}</td>
                  <td className="py-3 text-[var(--color-text-primary)]">{equipment.product.code} — {equipment.product.name}</td>
                  <td className="py-3"><StatusBadge status={equipment.status} /></td>
                  <td className="py-3 text-[var(--color-text-secondary)]">
                    {equipment.assignedOrg?.name ?? '—'}
                    {equipment.currentConsumerAccount?.name ? ` (${equipment.currentConsumerAccount.name})` : ''}
                  </td>
                  <td className="py-3 text-[var(--color-text-secondary)]">
                    Mês {equipment.comodatoMonthsElapsed} / {equipment.comodatoMonthsTotal}
                  </td>
                  <td className="py-3 text-right">
                    <form action={formAction} className="inline-block">
                      <input type="hidden" name="serialNumber" value={equipment.serialNumber} />
                      <button
                        type="submit"
                        disabled={isPending}
                        className="rounded border border-red-300 px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50 transition-colors"
                      >
                        {isPending ? 'Devolvendo...' : 'Registrar Devolução'}
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
