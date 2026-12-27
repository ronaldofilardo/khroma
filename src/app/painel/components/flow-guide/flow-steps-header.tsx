'use client';

import { FlowPerspectiveSwitch, type FlowPerspective } from './flow-perspective-switch';

type FlowStepsHeaderProps = {
  readonly activePerspective: FlowPerspective;
  readonly referenceLabel?: string;
  readonly onChangePerspective: (nextPerspective: FlowPerspective) => void;
  readonly onOpenModal: () => void;
  readonly onHide: () => void;
};

/** Cabeçalho da faixa de fluxo com alternador opcional e ações limpas (Hallmark). */
export function FlowStepsHeader({
  activePerspective,
  referenceLabel,
  onChangePerspective,
  onOpenModal,
  onHide,
}: FlowStepsHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">Entenda o fluxo completo</h2>
        {referenceLabel ? (
          <FlowPerspectiveSwitch
            activePerspective={activePerspective}
            referenceLabel={referenceLabel}
            onChange={onChangePerspective}
          />
        ) : null}
      </div>

      <div className="flex items-center gap-3 text-xs">
        <button type="button" onClick={onOpenModal} className="font-semibold text-[var(--accent-brand-text)] hover:underline">
          Ver mapa completo
        </button>
        <button type="button" onClick={onHide} className="text-[var(--text-muted)] hover:text-[var(--text-primary)]">
          Ocultar
        </button>
      </div>
    </div>
  );
}
