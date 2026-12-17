'use client';

import type { EquipmentBatchStatus } from '@/modules/equipment/domain/equipment-status';

export function BatchStatusBadge({
  status,
  currentCount,
  expectedQuantity,
}: {
  readonly status: EquipmentBatchStatus;
  readonly currentCount: number;
  readonly expectedQuantity: number;
}) {
  if (status === 'CONCLUIDO' || currentCount >= expectedQuantity) {
    return (
      <span className="rounded bg-[var(--status-active-surface)] px-2 py-0.5 text-[10px] font-bold text-[var(--status-active-text)]">
        Concluído ({currentCount}/{expectedQuantity})
      </span>
    );
  }

  if (status === 'EM_RECEBIMENTO') {
    return (
      <span className="rounded bg-[var(--status-info-surface)] px-2 py-0.5 text-[10px] font-bold text-[var(--status-info-text)]">
        Em Recebimento ({currentCount}/{expectedQuantity})
      </span>
    );
  }

  return (
    <span className="rounded bg-[var(--status-pending-surface)] px-2 py-0.5 text-[10px] font-bold text-[var(--status-pending-text)]">
      Aberto ({currentCount}/{expectedQuantity})
    </span>
  );
}
