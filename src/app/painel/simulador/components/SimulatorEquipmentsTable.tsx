'use client';

import type { StockTrackingPageDto, StockTrackingRowDto } from '@/modules/equipment/server/stock-tracking-types';
import { EquipmentLocationCell } from './EquipmentLocationCell';
import { ACTIVATION_STATUS_BADGES, EQUIPMENT_STATUS_BADGES, NOT_APPLICABLE_BADGE } from './simulator-equipment-labels';

type Props = {
  readonly pageData: StockTrackingPageDto;
  readonly isLoading: boolean;
  readonly onPageChange: (page: number) => void;
  readonly onSimulateSerial: (serialNumber: string) => void;
};

function EquipmentRow({ row, onSimulateSerial }: {
  readonly row: StockTrackingRowDto;
  readonly onSimulateSerial: (serialNumber: string) => void;
}) {
  const equipmentBadge = EQUIPMENT_STATUS_BADGES[row.inventoryStatus];
  const activationBadge = row.effectiveActivationStatus
    ? ACTIVATION_STATUS_BADGES[row.effectiveActivationStatus]
    : NOT_APPLICABLE_BADGE;
  return (
    <tr className="border-b border-[var(--color-border-subtle)] last:border-b-0">
      <td className="px-4 py-3">
        <div className="font-mono font-semibold text-[var(--color-text-primary)]">{row.serialNumber}</div>
        <div className="text-[11px] text-[var(--color-text-secondary)]">{row.productCode} — {row.productName}</div>
      </td>
      <td className="px-4 py-3">
        <span className={`inline-flex rounded border px-2 py-0.5 text-[11px] font-semibold ${equipmentBadge.className}`}>
          {equipmentBadge.label}
        </span>
      </td>
      <td className="px-4 py-3">
        <span className={`inline-flex rounded border px-2 py-0.5 text-[11px] font-semibold ${activationBadge.className}`}>
          {activationBadge.label}
        </span>
      </td>
      <td className="px-4 py-3">
        <div className="text-[var(--color-text-primary)]">{row.consumerName ?? '—'}</div>
        <div className="text-[11px] text-[var(--color-text-secondary)]">{row.integratorName ?? '—'}</div>
      </td>
      <td className="px-4 py-3">
        <EquipmentLocationCell gps={row.gps} consumerCep={row.consumerCep} locationPrecision={row.locationPrecision} />
      </td>
      <td className="px-4 py-3 text-right">
        <button
          type="button" onClick={() => onSimulateSerial(row.serialNumber)}
          className="rounded bg-[var(--accent-brand)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)]"
        >
          Simular esta série
        </button>
      </td>
    </tr>
  );
}

export function SimulatorEquipmentsTable({ pageData, isLoading, onPageChange, onSimulateSerial }: Props) {
  return (
    <div className="overflow-hidden rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)]">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[780px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] text-[11px] font-semibold text-[var(--color-text-secondary)]">
              <th scope="col" className="px-4 py-2.5">Série (S/N) e Produto</th>
              <th scope="col" className="px-4 py-2.5">Status do equipamento</th>
              <th scope="col" className="px-4 py-2.5">Status da licença</th>
              <th scope="col" className="px-4 py-2.5">Cliente e Integrador</th>
              <th scope="col" className="px-4 py-2.5">Localização</th>
              <th scope="col" className="px-4 py-2.5 text-right">Ação</th>
            </tr>
          </thead>
          <tbody className={isLoading ? 'opacity-60 transition-opacity' : undefined}>
            {pageData.rows.map((row) => <EquipmentRow key={row.id} row={row} onSimulateSerial={onSimulateSerial} />)}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-4 py-2.5 text-xs text-[var(--color-text-secondary)]">
        <span>Página {pageData.page} de {pageData.totalPages} — {pageData.totalCount} equipamento(s)</span>
        <div className="flex items-center gap-2">
          <button type="button" disabled={isLoading || pageData.page <= 1} onClick={() => onPageChange(pageData.page - 1)} className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-2.5 py-1 font-semibold text-[var(--color-text-primary)] disabled:opacity-50">
            Anterior
          </button>
          <button type="button" disabled={isLoading || pageData.page >= pageData.totalPages} onClick={() => onPageChange(pageData.page + 1)} className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-2.5 py-1 font-semibold text-[var(--color-text-primary)] disabled:opacity-50">
            Próxima
          </button>
        </div>
      </div>
    </div>
  );
}
