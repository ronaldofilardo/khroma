'use client';

import { TransportInvoiceField } from '@/app/painel/components/TransportInvoiceField';
import type { StockInventoryItemDto } from '../stock-types';

export function DistributorOrderSerialListForm({
  formId,
  requestId,
  formAction,
  availableStock,
  activeSerials,
  claimedByOthers,
  remaining,
  isPending,
  onToggleSerial,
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
    <form id={formId} action={formAction} className="flex flex-col gap-2">
      <input type="hidden" name="requestId" value={requestId} />
      <input type="hidden" name="serialNumbers" value={activeSerials.join(',')} />
      <TransportInvoiceField id={`transportInvoice-${requestId}`} />
      <div className="max-h-40 overflow-y-auto divide-y divide-[var(--color-border-subtle)] rounded border border-[var(--color-border-subtle)] px-2">
        {availableStock.map((stockUnit) => {
          const checked = activeSerials.includes(stockUnit.serialNumber);
          const claimedElsewhere = !checked && Boolean(claimedByOthers?.has(stockUnit.serialNumber));
          const limitReached = !checked && activeSerials.length >= remaining;
          return (
            <label key={stockUnit.id} className="flex items-center justify-between gap-3 py-1.5 px-1 hover:bg-[var(--color-surface-subtle)] cursor-pointer text-xs">
              <span className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={limitReached || claimedElsewhere || isPending}
                  onChange={() => onToggleSerial(stockUnit.serialNumber)}
                  className="rounded text-[var(--status-info-text)]"
                />
                <span className={`font-mono font-bold ${claimedElsewhere ? 'text-[var(--color-text-muted)] line-through' : 'text-[var(--color-text-primary)]'}`}>
                  {stockUnit.serialNumber}
                </span>
              </span>
              <span className="text-[11px] text-[var(--color-text-secondary)]">
                Lote: {stockUnit.batch?.code ?? 'Avulso'}
                {stockUnit.batch?.supplierInvoiceNumber ? ` · NF ${stockUnit.batch.supplierInvoiceNumber}` : ''}
              </span>
            </label>
          );
        })}
      </div>
    </form>
  );
}
