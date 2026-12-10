'use client';

import type { EquipmentItemDto } from '../types';
import { InTransitEquipmentRow } from './InTransitEquipmentRow';

export function IntegratorInTransitBatchGroup({
  batchCode,
  batchEquipments,
  onSelectBatch,
  onOpenKitModal,
  formAction,
  isPending,
}: {
  readonly batchCode: string;
  readonly batchEquipments: EquipmentItemDto[];
  readonly onSelectBatch: (batchCode: string, records: EquipmentItemDto[]) => void;
  readonly onOpenKitModal: (eq: EquipmentItemDto) => void;
  readonly formAction: (payload: FormData) => void;
  readonly isPending: boolean;
}) {
  const standaloneRecords = batchEquipments.filter((equipment) => !equipment.bundleComponents?.length);
  const invoiceNumbers = [
    ...new Set(
      batchEquipments
        .map((equipment) => equipment.movements?.[0]?.dispatchDocument?.documentNumber)
        .filter((doc): doc is string => Boolean(doc)),
    ),
  ];

  return (
    <div className="border border-[var(--color-border-subtle)] rounded-lg p-4 bg-[var(--surface-subtle)]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3 mb-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-[var(--text-primary)]">Remessa / Lote:</span>
          <span className="font-mono font-bold text-xs text-indigo-400">{batchCode}</span>
          <span className="text-xs text-[var(--text-secondary)]">({batchEquipments.length} itens aguardando)</span>
          {invoiceNumbers.map((invoice) => (
            <span
              key={invoice}
              className="rounded bg-sky-500/15 border border-sky-500/30 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-sky-300"
            >
              NF Remessa: {invoice}
            </span>
          ))}
        </div>
        {standaloneRecords.length > 0 && (
          <button
            type="button"
            onClick={() => onSelectBatch(batchCode, standaloneRecords)}
            className="rounded bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors self-start sm:self-auto"
          >
            📦 Conferir e Receber Lote ({standaloneRecords.length})
          </button>
        )}
      </div>
      <div className="divide-y divide-[var(--border-subtle)]">
        {batchEquipments.map((equipment) => (
          <InTransitEquipmentRow
            key={equipment.id}
            equipment={equipment}
            onOpenKitModal={onOpenKitModal}
            formAction={formAction}
            isPending={isPending}
          />
        ))}
      </div>
    </div>
  );
}
