'use client';

import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { EquipmentItemDto } from '../types';
import { FulfillStockSelection } from './FulfillStockSelection';

export function KitGroupRequestPickerRow({
  requestRecord,
  matchingStock,
  selectedSerials,
  onToggleSerial,
}: {
  readonly requestRecord: EquipmentRequestDto;
  readonly matchingStock: readonly EquipmentItemDto[];
  readonly selectedSerials: readonly string[];
  readonly onToggleSerial: (serial: string) => void;
}) {
  const remaining = Math.max(0, requestRecord.quantity - (requestRecord._count?.fulfillments ?? 0));
  return (
    <div className="rounded border border-[var(--color-border-subtle)] bg-[var(--surface-subtle)] p-3 space-y-2">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-[var(--color-text-primary)]">
          {requestRecord.requestCode} — {requestRecord.product.code} {requestRecord.product.name}
        </span>
        <span className="font-mono text-[11px] text-[var(--color-text-secondary)]">
          {selectedSerials.length}/{remaining} un.
        </span>
      </div>
      {matchingStock.length === 0 ? (
        <p className="text-[11px] text-[var(--status-pending-text)]">Sem estoque local disponível para este modelo.</p>
      ) : (
        <FulfillStockSelection
          equipment={matchingStock}
          selectedSerials={selectedSerials}
          onToggleSerial={onToggleSerial}
          maxSelectable={remaining}
        />
      )}
    </div>
  );
}
