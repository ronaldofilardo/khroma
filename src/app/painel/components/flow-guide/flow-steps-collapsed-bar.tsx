type FlowStepsCollapsedBarProps = {
  readonly onOpenModal: () => void;
  readonly onExpand: () => void;
};

/** Versão recolhida da faixa de fluxo, mantendo acesso ao mapa completo. */
export function FlowStepsCollapsedBar({ onOpenModal, onExpand }: FlowStepsCollapsedBarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--surface-card)] px-4 py-2 text-xs">
      <span className="text-[var(--text-secondary)]">Entenda o fluxo completo do seu perfil</span>
      <div className="flex items-center gap-3">
        <button type="button" onClick={onOpenModal} className="font-semibold text-[var(--accent-brand-text)] hover:underline">
          Ver mapa completo
        </button>
        <button type="button" onClick={onExpand} className="font-medium text-[var(--text-primary)] hover:underline">
          Exibir faixa
        </button>
      </div>
    </div>
  );
}
