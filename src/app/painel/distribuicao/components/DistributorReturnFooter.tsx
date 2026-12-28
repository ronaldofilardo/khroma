'use client';

import { useActionState, useEffect } from 'react';
import { returnEquipmentAction } from '@/modules/equipment/server/custody-actions';
import type { StockSerialDetailDto } from '@/modules/equipment/server/stock-tracking-detail-types';
import { initialCustodyActionState } from '../types';
import { Heading } from '@/design-system/typography/heading';

const RETURNABLE_STATUSES = new Set(['EM_TRANSITO_INTEGRADOR', 'CONSIGNADO_INTEGRADOR', 'INSTALADO']);

type Props = {
  readonly detail: StockSerialDetailDto;
  readonly canReturn: boolean;
  readonly onSelectSerial: (serialNumber: string) => void;
  readonly onReturnConfirmed: () => void;
};

export function DistributorReturnFooter({ detail, canReturn, onSelectSerial, onReturnConfirmed }: Props) {
  const [state, formAction, isPending] = useActionState(returnEquipmentAction, initialCustodyActionState);

  useEffect(() => {
    if (state.ok) onReturnConfirmed();
  }, [state, onReturnConfirmed]);

  if (!canReturn || !RETURNABLE_STATUSES.has(detail.inventoryStatus)) return null;

  const isKitComponent = detail.kitInfo.kitRole === 'KIT_COMPONENT';
  const parentSerial = detail.kitInfo.parent?.serialNumber ?? null;

  return (
    <section className="space-y-2 rounded-lg border border-[var(--status-danger-border)] bg-[var(--color-surface-subtle)] p-3">
      <Heading as="h3" variant="eyebrow" className="text-[var(--status-danger-text)]">
        Logística Reversa (Devolução ao Distribuidor)
      </Heading>
      {state.message && (
        <div className={`rounded p-2 text-xs font-semibold ${state.ok ? 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]' : 'bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]'}`}>
          {state.message}
        </div>
      )}
      {isKitComponent ? (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-text-secondary)]">
          <span>Componentes acoplados devem ser devolvidos pelo equipamento principal do kit.</span>
          {parentSerial && (
            <button
              type="button"
              onClick={() => onSelectSerial(parentSerial)}
              className="rounded border border-[var(--status-info-border)] px-2.5 py-1 text-xs font-semibold text-[var(--status-info-text)] hover:bg-[var(--status-info-surface)]"
            >
              Abrir Kit Pai ({parentSerial})
            </button>
          )}
        </div>
      ) : (
        <form action={formAction} className="flex flex-wrap items-center justify-between gap-2">
          <input type="hidden" name="serialNumber" value={detail.serialNumber} />
          <p className="text-xs text-[var(--color-text-secondary)]">
            A devolução encerra o comodato e as soluções vinculadas a este equipamento.
          </p>
          <button
            type="submit"
            disabled={isPending}
            className="rounded border border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] px-3 py-1.5 text-xs font-bold text-[var(--status-danger-text)] hover:opacity-90 disabled:opacity-50"
          >
            {isPending ? 'Devolvendo...' : 'Registrar Devolução'}
          </button>
        </form>
      )}
    </section>
  );
}
