'use client';

type FooterProps = {
  readonly isPending: boolean;
  readonly canSaveOpenBatch: boolean;
  readonly hasDuplicates: boolean;
  readonly onClose: () => void;
  readonly openBatchAction: (formData: FormData) => void;
};

export function CreateBatchModalFooter({
  isPending,
  canSaveOpenBatch,
  hasDuplicates,
  onClose,
  openBatchAction,
}: FooterProps) {
  const duplicateTitle = hasDuplicates ? 'Corrija os números de série duplicados antes de salvar.' : undefined;

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-[var(--border-subtle)]">
      <div className="text-[11px] text-[var(--text-secondary)] italic">
        * Lotes abertos podem ser bipados no galpão via mobile pelo estoquista.
      </div>
      <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
        <button
          type="button"
          onClick={onClose}
          className="rounded border border-[var(--border-default)] px-3 py-1.5 font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors"
        >
          Cancelar
        </button>
        <button
          type="submit"
          formNoValidate
          formAction={openBatchAction}
          disabled={isPending || !canSaveOpenBatch || hasDuplicates}
          aria-busy={isPending}
          title={duplicateTitle ?? (!canSaveOpenBatch ? 'Todos os seriais foram preenchidos. Grave no Estoque Central.' : undefined)}
          className="rounded border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] px-3.5 py-1.5 font-semibold text-[var(--status-pending-text)] hover:bg-[var(--status-pending-surface)] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          Salvar Lote em Aberto
        </button>
        <button
          type="submit"
          formNoValidate
          disabled={isPending || hasDuplicates}
          aria-busy={isPending}
          title={duplicateTitle}
          className="rounded bg-[var(--accent-brand)] px-3.5 py-1.5 font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isPending ? 'Gravando…' : 'Gravar no Estoque Central'}
        </button>
      </div>
    </div>
  );
}
