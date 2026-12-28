'use client';

type OnboardingCollapsedBarProps = {
  readonly optional: boolean;
  readonly progressPercent: number;
  readonly isPending: boolean;
  readonly onReopen: () => void;
};

/** Versão recolhida do guia: mostra o progresso e um atalho para reabrir. */
export function OnboardingCollapsedBar({
  optional,
  progressPercent,
  isPending,
  onReopen,
}: OnboardingCollapsedBarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--surface-card)] px-4 py-2 text-xs">
      <span className="text-[var(--color-text-secondary)]">
        {optional ? 'Guia opcional' : 'Progresso inicial'}:{' '}
        <strong className="text-[var(--color-text-primary)]">{progressPercent}%</strong>
      </span>
      <button
        type="button"
        onClick={onReopen}
        disabled={isPending}
        className="cursor-pointer font-semibold text-[var(--accent-brand-text)] hover:underline disabled:cursor-not-allowed disabled:opacity-50"
      >
        {optional ? 'Abrir guia' : 'Exibir guia de primeiros passos'}
      </button>
    </div>
  );
}
