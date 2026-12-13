'use client';

import { Modal } from '@/design-system/primitives/modal';
import type { EquipmentTimelineDto } from '@/modules/equipment/domain/movement-types';
import { TimelineMetaSummary, TimelineMovementsList } from './EquipmentTimelineParts';

type Props = {
  readonly timeline: EquipmentTimelineDto | null;
  readonly error: string | null;
  readonly onClose: () => void;
};

export function EquipmentTimelineModal({ timeline, error, onClose }: Props) {
  const description = timeline
    ? `${timeline.productLabel} · Status: ${timeline.status}${timeline.activationStatus ? ` · Licença: ${timeline.activationStatus}` : ''}`
    : undefined;

  return (
    <Modal
      isOpen={Boolean(timeline || error)}
      onClose={onClose}
      confirmOnDismiss={false}
      size="xl"
      title={`Rastreabilidade: ${timeline?.serialNumber ?? 'Equipamento'}`}
      description={description}
    >
      {error && (
        <div className="mb-3 rounded bg-[var(--status-danger-surface)] p-3 text-xs font-semibold text-[var(--status-danger-text)]">
          {error}
        </div>
      )}
      {timeline && (
        <div className="space-y-3 text-xs">
          <TimelineMetaSummary timeline={timeline} />
          <TimelineMovementsList movements={timeline.movements} />
        </div>
      )}
    </Modal>
  );
}
