'use client';

import { useEffect, useState } from 'react';
import { Modal } from '@/design-system/primitives/modal';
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

  const productSummary = equipmentRecords.reduce((acc, equipment) => {
    const label = `${equipment.product.code} — ${equipment.product.name}`;
    acc[label] = (acc[label] ?? 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <Modal
      isOpen={isOpen && equipmentRecords.length > 0}
      onClose={onClose}
      confirmOnDismiss={false}
      size="lg"
      title="Conferência Física & Recebimento de Lote"
    >
      <div className="mb-4 rounded-md border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] p-3 text-xs text-[var(--status-pending-text)]">
        <div className="font-bold flex items-center gap-1.5 mb-1">
          CONFERÊNCIA OBRIGATÓRIA DE SÉRIES E PRODUTOS:
        </div>
        <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
          Confira presencialmente as etiquetas e números de série de cada produto antes de confirmar. Ao dar entrada, estes equipamentos passam formalmente para a sua custódia física.
        </p>
      </div>

      {errorMessage && (
        <div className="mb-4 rounded bg-[var(--status-danger-surface)] p-2.5 text-xs font-semibold text-[var(--status-danger-text)]">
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
              <span key={productLabel} className="rounded bg-[var(--status-info-surface)] border border-[var(--status-info-border)] px-2 py-0.5 font-bold text-[var(--status-info-text)]">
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
        <input type="hidden" name="serialNumbers" value={selectedSerials.join(',')} />
        <input type="hidden" name="stage" value={stage} />
        <button type="button" onClick={onClose} className="rounded border border-[var(--border-default)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]">
          Cancelar
        </button>
        <button type="submit" disabled={isPending || selectedSerials.length === 0} aria-busy={isPending} className="rounded bg-[var(--accent-brand)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)] disabled:opacity-50 transition-colors">
          {isPending ? 'Confirmando Entrada…' : `Conferi ${selectedSerials.length} Serial(is) e Aceito`}
        </button>
      </form>
    </Modal>
  );
}
