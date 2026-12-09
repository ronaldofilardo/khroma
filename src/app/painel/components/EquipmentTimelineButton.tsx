'use client';

import { useState, useTransition } from 'react';
import { getEquipmentTimelineAction } from '@/modules/equipment/server/equipment-timeline-action';
import type { EquipmentTimelineDto } from '@/modules/equipment/domain/movement-types';
import { EquipmentTimelineModal } from './EquipmentTimelineModal';

export function EquipmentTimelineButton({ serialNumber }: { readonly serialNumber: string }) {
  const [isPending, startTransition] = useTransition();
  const [timeline, setTimeline] = useState<EquipmentTimelineDto | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleOpen() {
    startTransition(async () => {
      const result = await getEquipmentTimelineAction(serialNumber);
      if (result.ok) {
        setError(null);
        setTimeline(result.data);
      } else {
        setTimeline(null);
        setError(result.message);
      }
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        disabled={isPending}
        className="rounded border border-[var(--border-default)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-50"
      >
        {isPending ? '...' : 'Histórico'}
      </button>
      <EquipmentTimelineModal
        timeline={timeline}
        error={error}
        onClose={() => { setTimeline(null); setError(null); }}
      />
    </>
  );
}
