'use client';

import { TransportInvoiceField } from '@/app/painel/components/TransportInvoiceField';
import type { EquipmentItemDto, IntegratorOptionDto } from '../types';
import { ReadyStockSerialRow } from './ReadyStockSerialRow';

type DispatchFormProps = {
  readonly formAction: (payload: FormData) => void;
  readonly isPending: boolean;
  readonly selectedSerials: readonly string[];
  readonly selectedIntegratorId: string;
  readonly onSelectIntegrator: (value: string) => void;
  readonly integrators: readonly IntegratorOptionDto[];
  readonly filteredStock: readonly EquipmentItemDto[];
  readonly onToggleSerial: (serial: string) => void;
};

export function ReadyStockDispatchForm({
  formAction,
  isPending,
  selectedSerials,
  selectedIntegratorId,
  onSelectIntegrator,
  integrators,
  filteredStock,
  onToggleSerial,
}: DispatchFormProps) {
  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="serialNumbers" value={selectedSerials.join(',')} />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
        <div>
          <label htmlFor="integratorOrgId" className="block text-xs font-semibold text-[var(--color-text-primary)] mb-1">
            Destinatário (Integrador Regional):
          </label>
          <select
            id="integratorOrgId"
            name="integratorOrgId"
            value={selectedIntegratorId}
            onChange={(event) => onSelectIntegrator(event.target.value)}
            required
            className="w-full rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-3 py-2 text-xs text-[var(--color-text-primary)]"
          >
            <option value="">Selecione o integrador credenciado...</option>
            {integrators.map((integrator) => (
              <option key={integrator.id} value={integrator.id}>{integrator.name}</option>
            ))}
          </select>
        </div>
        <TransportInvoiceField id="readyStockTransportInvoice" />
        <button
          type="submit"
          disabled={isPending || selectedSerials.length === 0}
          className="w-full rounded bg-[var(--accent-brand)] px-4 py-2 text-xs font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)] disabled:opacity-50 transition-colors"
        >
          {isPending ? 'Despachando...' : `Despachar ${selectedSerials.length} Equipamento(s) p/ Integrador`}
        </button>
      </div>
      <div className="max-h-48 overflow-y-auto divide-y divide-[var(--color-border-subtle)] border rounded p-2">
        {filteredStock.map((equipment) => (
          <ReadyStockSerialRow
            key={equipment.id}
            equipment={equipment}
            isChecked={selectedSerials.includes(equipment.serialNumber)}
            onToggle={onToggleSerial}
          />
        ))}
      </div>
    </form>
  );
}
