'use client';

import { useEffect, useState } from 'react';
import type { EquipmentItemDto } from '../types';
import { ConfirmBatchReceiptList } from './ConfirmBatchReceiptList';

type ModalProps = {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly batchCode: string;
  readonly equipmentRecords: readonly EquipmentItemDto[];
  readonly stage: 'GESTOR' | 'INTEGRADOR';
  readonly isPending: boolean;
  readonly formAction: (formData: FormData) => void;
  readonly errorMessage?: string | null;
};

export function ConfirmBatchReceiptModal({
  isOpen, onClose, batchCode, equipmentRecords, stage, isPending, formAction, errorMessage,
}: ModalProps) {
  const [selectedSerials, setSelectedSerials] = useState<string[]>(() =>
    equipmentRecords.map((equipment) => equipment.serialNumber),
  );

  useEffect(() => {
    setSelectedSerials(equipmentRecords.map((equipment) => equipment.serialNumber));
  }, [equipmentRecords]);

  if (!isOpen || equipmentRecords.length === 0) return null;

  const toggleSerial = (serial: string) => {
    setSelectedSerials((prev) =>
      prev.includes(serial) ? prev.filter((entry) => entry !== serial) : [...prev, serial],
    );
  };

  const toggleAll = () => {
    setSelectedSerials((prev) =>
      prev.length === equipmentRecords.length ? [] : equipmentRecords.map((equipment) => equipment.serialNumber),
    );
  };

  const serials = selectedSerials.join(',');
  const productSummary = equipmentRecords.reduce((acc, equipment) => {
    const label = `${equipment.product.code} — ${equipment.product.name}`;
    acc[label] = (acc[label] ?? 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-lg border border-[var(--border-default)] bg-[var(--surface-overlay)] p-6 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="mb-4 flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <h2 className="text-base font-bold text-[var(--text-primary)]">📦 Conferência Física & Recebimento de Lote</h2>
          <button type="button" onClick={onClose} className="text-[var(--text-muted)] hover:text-[var(--text-primary)]">✕</button>
        </div>

        <div className="mb-4 rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-500 dark:text-amber-400">
          <div className="font-bold flex items-center gap-1.5 mb-1">
            <span>⚠️</span> CONFERÊNCIA OBRIGATÓRIA DE SÉRIES E PRODUTOS:
          </div>
          <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
            Confira presencialmente as etiquetas e números de série de cada produto antes de confirmar. Ao dar entrada, estes equipamentos passam formalmente para a sua custódia física.
          </p>
        </div>

        {errorMessage && (
          <div className="mb-4 rounded bg-red-50 p-2.5 text-xs font-semibold text-red-800">
            {errorMessage}
          </div>
        )}

        <div className="flex flex-col gap-3 text-xs mb-4">
          <div className="flex justify-between border-b border-[var(--border-subtle)] pb-2">
            <span className="text-[var(--text-secondary)]">Lote / Remessa:</span>
            <span className="font-mono font-bold text-[var(--text-primary)]">{batchCode}</span>
          </div>

          <div>
            <span className="font-semibold text-[var(--text-primary)] block mb-1">Composição do Lote:</span>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(productSummary).map(([productLabel, count]) => (
                <span key={productLabel} className="rounded bg-indigo-500/10 border border-indigo-500/30 px-2 py-0.5 font-bold text-indigo-400">
                  {count}x {productLabel}
                </span>
              ))}
            </div>
          </div>

          <ConfirmBatchReceiptList
            equipmentRecords={equipmentRecords}
            selectedSerials={selectedSerials}
            onToggleSerial={toggleSerial}
            onToggleAll={toggleAll}
          />
        </div>

        <form action={formAction} className="flex justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
          <input type="hidden" name="serialNumbers" value={serials} />
          <input type="hidden" name="stage" value={stage} />
          <button type="button" onClick={onClose} className="rounded border border-[var(--border-default)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]">
            Cancelar
          </button>
          <button type="submit" disabled={isPending || selectedSerials.length === 0} className="rounded bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors">
            {isPending ? 'Confirmando Entrada...' : `Conferi ${selectedSerials.length} Serial(is) e Aceito`}
          </button>
        </form>
      </div>
    </div>
  );
}
