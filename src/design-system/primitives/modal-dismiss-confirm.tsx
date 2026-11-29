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
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center rounded-xl bg-[var(--color-surface)]/95 p-6 text-center backdrop-blur-xs">
      <h4 className="text-sm font-bold text-[var(--color-text-primary)]">
        Abandonar cadastro?
      </h4>
      <p className="mt-1 text-xs text-gray-600 max-w-xs">
        Os dados preenchidos serão perdidos. Deseja realmente fechar este formulário?
      </p>
      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="rounded border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
        >
          Continuar editando
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="rounded bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 transition-colors"
        >
          Sim, abandonar
        </button>
      </div>
    </div>
  );
}
