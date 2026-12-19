import type { ReactNode } from 'react';
import clsx from 'clsx';
import Link from 'next/link';
import { AcademyIcon } from './icons';
import type { AcademyIconName, StepData, Tone } from '../content/types';

const TONE_CLASS: Record<Tone, string> = {
  accent: 'academy-callout',
  trust: 'academy-callout academy-callout-trust',
  ok: 'academy-callout academy-callout-ok',
  warn: 'academy-callout academy-callout-warn',
};

const TONE_ICON: Record<Tone, AcademyIconName> = {
  accent: 'sparkles',
  trust: 'shield',
  ok: 'check',
  warn: 'alert',
};

/** Parágrafos corridos. */
export function Paragraphs({ items }: { items: readonly string[] }) {
  return (
    <div className="space-y-3">
      {items.map((paragraph, index) => (
        <p key={index} className="leading-relaxed text-[var(--academy-text-2)]">
          {paragraph}
        </p>
      ))}
    </div>
  );
}

/** Passos numerados (jornada guiada). */
export function Steps({ items }: { items: readonly StepData[] }) {
  return (
    <ol className="space-y-4">
      {items.map((step, index) => (
        <li key={index} className="flex gap-4">
          <span className="academy-step-number" aria-hidden="true">
            {index + 1}
          </span>
          <div className="min-w-0 pt-0.5">
            {step.href ? (
              <Link
                href={step.href}
                className="font-semibold text-[var(--academy-text)] hover:text-[var(--academy-accent-text)] hover:underline"
              >
                {step.title}
              </Link>
            ) : (
              <p className="font-semibold text-[var(--academy-text)]">{step.title}</p>
            )}
            {step.description ? (
              <p className="mt-1 text-sm leading-relaxed text-[var(--academy-text-2)]">{step.description}</p>
            ) : null}
            {step.hint ? (
              <p className="mt-1 text-xs leading-relaxed text-[var(--academy-text-3)]">{step.hint}</p>
            ) : null}
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Destaque contextual (dica, regra, cuidado). */
export function Callout({ tone = 'accent', title, text }: { tone?: Tone; title?: string; text: string }) {
  return (
    <div className={clsx('flex gap-3 p-4', TONE_CLASS[tone])}>
      <AcademyIcon name={TONE_ICON[tone]} className="mt-0.5 h-5 w-5 flex-none text-[var(--academy-accent-text)]" />
      <div className="min-w-0">
        {title ? <p className="font-semibold text-[var(--academy-text)]">{title}</p> : null}
        <p className={clsx('text-sm leading-relaxed text-[var(--academy-text-2)]', title && 'mt-1')}>{text}</p>
      </div>
    </div>
  );
}

/** Lista de verificação (tarefas do perfil). */
export function CheckList({ title, items }: { title?: string; items: readonly string[] }) {
  return (
    <div>
      {title ? (
        <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-[var(--academy-text-3)]">{title}</p>
      ) : null}
      <ul className="space-y-2">
        {items.map((entry, index) => (
          <li key={index} className="flex items-start gap-3 text-sm text-[var(--academy-text-2)]">
            <AcademyIcon name="check" className="mt-0.5 h-4 w-4 flex-none text-[var(--academy-ok)]" />
            <span className="leading-relaxed">{entry}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Wrapper de seção com âncora (`#id`) — o roadmap linka direto aqui. */
export function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="academy-anchor-target scroll-mt-24 pt-10 first:pt-0">
      <h2 className="text-xl font-semibold tracking-tight text-[var(--academy-text)]">{title}</h2>
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}
