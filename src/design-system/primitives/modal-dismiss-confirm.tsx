'use client';

/** Confirmação de descarte exibida sobre o modal quando há dados em edição. */
export function ModalDismissConfirm({
  onCancel,
  onConfirm,
}: {
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}) {
  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center rounded-xl bg-[var(--surface-overlay)]/95 p-6 text-center backdrop-blur-xs">
      <h4 className="text-sm font-bold text-[var(--color-text-primary)]">
        Abandonar cadastro?
      </h4>
      <p className="mt-1 text-xs text-[var(--color-text-secondary)] max-w-xs">
        Os dados preenchidos serão perdidos. Deseja realmente fechar este formulário?
      </p>
      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--surface-card)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text-primary)] hover:bg-[var(--surface-subtle)] transition-colors"
        >
          Continuar editando
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="rounded-[var(--radius-md)] bg-[var(--status-danger-text)] px-3 py-1.5 text-xs font-semibold text-[var(--text-inverse)] hover:opacity-90 transition-opacity"
        >
          Sim, abandonar
        </button>
      </div>
    </div>
  );
}
