'use client';

import type { OptionDto } from '../stock-types';
import type { SerialSlotDraft } from './useBatchSerialModalState';
import { Label } from '@/design-system/typography/label';

type MissingInputsProps = {
  readonly entries: readonly SerialSlotDraft[];
  readonly products: readonly OptionDto[];
  readonly startIndex: number;
  readonly onChangeSerial: (slotIndex: number, serialValue: string) => void;
  readonly onChangeProduct: (slotIndex: number, productId: string) => void;
};

export function BatchSerialMissingInputs({
  entries,
  products,
  startIndex,
  onChangeSerial,
  onChangeProduct,
}: MissingInputsProps) {
  if (entries.length === 0) {
    return (
      <div className="rounded border border-[var(--status-active-border)] bg-[var(--status-active-surface)] p-3 text-center text-xs font-semibold text-[var(--status-active-text)]">
        Todas as unidades previstas deste lote já foram conferidas.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-primary)]">
        <span>Vincule produto e número de série ({entries.length} faltante(s)):</span>
        <span className="text-xs text-[var(--text-muted)]">Preencha ou bipe cada S/N</span>
      </div>
      <div className="flex flex-col gap-2 max-h-60 overflow-y-auto p-2 rounded border border-[var(--border-subtle)] bg-[var(--surface-inset)]">
        {entries.map((entry, slotIndex) => {
          const unitNumber = startIndex + slotIndex + 1;
          const isFilled = entry.serialNumber.trim().length > 0;
          const serialInputClass = isFilled
            ? 'border-[var(--status-active-border)] bg-[var(--status-active-surface)] text-[var(--status-active-text)] font-bold'
            : 'border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]';
          return (
            <div key={`missing-slot-${slotIndex}`} className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded border border-[var(--border-subtle)] bg-[var(--surface-card)] p-2">
              <div className="flex flex-col gap-1">
                <Label htmlFor={`missing-product-${slotIndex}`} size="xs" weight="semibold" className="text-[var(--text-secondary)]">
                  Unidade #{unitNumber} — Produto/Equipamento
                </Label>
                <select
                  id={`missing-product-${slotIndex}`}
                  value={entry.productId}
                  onChange={(event) => onChangeProduct(slotIndex, event.target.value)}
                  className="w-full rounded border border-[var(--border-default)] bg-[var(--surface-inset)] px-2 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--status-info-border)]"
                >
                  <option value="">Selecione o produto...</option>
                  {products.map((prod) => (
                    <option key={prod.id} value={prod.id}>
                      {prod.code ? `${prod.code} — ` : ''}{prod.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor={`missing-serial-${slotIndex}`} size="xs" weight="semibold" className="text-[var(--text-secondary)]">
                  Unidade #{unitNumber} — Número de Série (S/N)
                </Label>
                <input
                  id={`missing-serial-${slotIndex}`}
                  type="text"
                  value={entry.serialNumber}
                  placeholder={`S/N da unidade #${unitNumber}`}
                  onChange={(event) => onChangeSerial(slotIndex, event.target.value)}
                  className={`w-full rounded border px-2.5 py-1.5 text-xs font-mono transition-colors focus:border-[var(--status-info-border)] ${serialInputClass}`}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
