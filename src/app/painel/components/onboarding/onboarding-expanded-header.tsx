'use client';

type OnboardingExpandedHeaderProps = {
  readonly optional: boolean;
  readonly progressPercent: number;
  readonly isPending: boolean;
  readonly onDismiss: () => void;
};

/** Cabeçalho do guia aberto: título, progresso e ação de ocultar. */
export function OnboardingExpandedHeader({
  optional,
  progressPercent,
  isPending,
  onDismiss,
}: OnboardingExpandedHeaderProps) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[var(--color-text-primary)]">
            {optional ? 'Guia opcional de primeiros passos' : 'Primeiros Passos — Boas-vindas ao KHROMA CRM'}
          </h3>
          <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
            {optional
              ? 'Use quando quiser. Nada aqui é obrigatório.'
              : 'Complete os passos essenciais para iniciar sua operação. Operações individuais podem dispensar equipes.'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold text-[var(--color-text-primary)]">{progressPercent}% concluído</span>
          <button
            type="button"
            onClick={onDismiss}
            disabled={isPending}
            className="text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
          >
            Ocultar guia ✕
          </button>
        </div>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-inset)]">
        <div
          className="h-full bg-[var(--accent-brand)] transition-[width] duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>
    </>
  );
}
