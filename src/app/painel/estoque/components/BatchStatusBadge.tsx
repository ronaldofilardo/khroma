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
      <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
        Concluído ({currentCount}/{expectedQuantity})
      </span>
    );
  }

  if (status === 'EM_RECEBIMENTO') {
    return (
      <span className="rounded bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-800">
        Em Recebimento ({currentCount}/{expectedQuantity})
      </span>
    );
  }

  return (
    <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
      Aberto ({currentCount}/{expectedQuantity})
    </span>
  );
}
