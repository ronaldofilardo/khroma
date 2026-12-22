'use client';

import { TransportInvoiceField } from '@/app/painel/components/TransportInvoiceField';
import type { StockInventoryItemDto } from '../stock-types';

function resolveChipTone(checked: boolean, claimedElsewhere: boolean, isReservedHere: boolean): string {
  if (checked) return 'border-[var(--status-info-border)] bg-[var(--status-info-surface)] text-[var(--status-info-text)]';
  if (claimedElsewhere) return 'border-[var(--color-border-subtle)] bg-[var(--color-surface)] text-[var(--color-text-muted)] line-through opacity-60';
  if (isReservedHere) return 'border-[var(--status-active-border)] bg-[var(--status-active-surface)] text-[var(--status-active-text)]';
  return 'border-[var(--color-border-subtle)] bg-[var(--color-surface)] text-[var(--color-text-primary)] hover:border-[var(--status-info-border)]';
}

function buildChipTitle(unit: StockInventoryItemDto, isReservedHere: boolean): string {
  const prefix = isReservedHere ? 'Reservado para este pedido · ' : '';
  const nfPart = unit.batch?.supplierInvoiceNumber ? ` · NF ${unit.batch.supplierInvoiceNumber}` : '';
  return `${prefix}Lote: ${unit.batch?.code ?? 'Avulso'}${nfPart}`;
}

export function DistributorOrderSerialListForm({
  formId, requestId, formAction, availableStock, activeSerials,
  claimedByOthers, remaining, isPending, onToggleSerial,
}: {
  readonly formId: string;
  readonly requestId: string;
  readonly formAction: (payload: FormData) => void;
  readonly availableStock: readonly StockInventoryItemDto[];
  readonly activeSerials: readonly string[];
  readonly claimedByOthers?: ReadonlySet<string>;
  readonly remaining: number;
  readonly isPending: boolean;
  readonly onToggleSerial: (serial: string) => void;
}) {
  return (
    <form id={formId} action={formAction} className="flex flex-col gap-1.5">
      <input type="hidden" name="requestId" value={requestId} />
      <input type="hidden" name="serialNumbers" value={activeSerials.join(',')} />
      <TransportInvoiceField id={`transportInvoice-${requestId}`} />
      <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-1.5">
        {availableStock.map((stockUnit) => {
          const checked = activeSerials.includes(stockUnit.serialNumber);
          const claimedElsewhere = !checked && Boolean(claimedByOthers?.has(stockUnit.serialNumber));
          const isDisabled = claimedElsewhere || isPending || (!checked && activeSerials.length >= remaining);
          const isReservedHere = stockUnit.demandAllocation?.status === 'RESERVADA' && stockUnit.demandAllocation.equipmentRequestId === requestId;
          return (
            <label
              key={stockUnit.id}
              title={buildChipTitle(stockUnit, isReservedHere)}
              className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px] font-mono font-semibold transition-colors ${isDisabled ? 'cursor-not-allowed' : 'cursor-pointer'} ${resolveChipTone(checked, claimedElsewhere, isReservedHere)}`}
            >
              <input type="checkbox" checked={checked} disabled={isDisabled} onChange={() => onToggleSerial(stockUnit.serialNumber)} className="h-3 w-3 rounded text-[var(--status-info-text)]" />
              {isReservedHere && <span aria-hidden="true" className="text-[10px]">★</span>}
              <span>{stockUnit.serialNumber}</span>
            </label>
          );
        })}
      </div>
    </form>
  );
}
