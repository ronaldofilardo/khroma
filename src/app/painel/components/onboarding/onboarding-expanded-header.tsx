'use client';

import Link from 'next/link';
import { Heading } from '@/design-system/typography/heading';

type OnboardingExpandedHeaderProps = {
  readonly optional: boolean;
  readonly progressPercent: number;
  readonly isPending: boolean;
  readonly onDismiss: () => void;
  readonly academyHref?: string;
};

/** Cabeçalho do guia aberto: título, progresso e ação de ocultar. */
export function OnboardingExpandedHeader({
  optional,
  progressPercent,
  isPending,
  onDismiss,
  academyHref,
}: OnboardingExpandedHeaderProps) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Heading as="h3" variant="section" className="font-bold">
            {optional ? 'Guia opcional de primeiros passos' : 'Primeiros Passos — Boas-vindas ao KHROMA CRM'}
          </Heading>
          <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
            {optional
              ? 'Use quando quiser. Nada aqui é obrigatório.'
              : 'Complete os passos essenciais para iniciar sua operação. Operações individuais podem dispensar equipes.'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold text-[var(--color-text-primary)]">{progressPercent}% concluído</span>
          {academyHref ? (
            <Link href={academyHref} className="text-xs font-medium text-[var(--accent-brand-text)] hover:underline">
              Manual do perfil
            </Link>
          ) : null}
          <button
            type="button"
            onClick={onDismiss}
            disabled={isPending}
            className="text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
          >
            Ocultar guia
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
