'use client';

import { useEffect } from 'react';
import type { EquipmentTimelineDto } from '@/modules/equipment/domain/movement-types';
import { TimelineMetaSummary, TimelineMovementsList } from './EquipmentTimelineParts';

type Props = {
  readonly timeline: EquipmentTimelineDto | null;
  readonly error: string | null;
  readonly onClose: () => void;
};

export function EquipmentTimelineModal({ timeline, error, onClose }: Props) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  if (!timeline && !error) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Histórico de movimentação do equipamento"
        className="w-full max-w-xl rounded-lg border border-[var(--border-default)] bg-[var(--surface-overlay)] p-6 shadow-xl max-h-[85vh] overflow-y-auto"
      >
        <div className="mb-4 flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Rastreabilidade: {timeline?.serialNumber ?? 'Equipamento'}
            </h2>
            {timeline && (
              <p className="text-xs text-[var(--text-secondary)]">
                {timeline.productLabel} · Status: {timeline.status}
                {timeline.activationStatus ? ` · Licença: ${timeline.activationStatus}` : ''}
              </p>
            )}
          </div>
          <button type="button" onClick={onClose} aria-label="Fechar" className="text-[var(--text-muted)] hover:text-[var(--text-primary)]">✕</button>
        </div>

        {error && <div className="mb-3 rounded bg-red-500/10 p-3 text-xs font-semibold text-red-400">{error}</div>}
        {timeline && (
          <div className="space-y-3 text-xs">
            <TimelineMetaSummary timeline={timeline} />
            <TimelineMovementsList movements={timeline.movements} />
          </div>
        )}
      </div>
    </div>
  );
}
