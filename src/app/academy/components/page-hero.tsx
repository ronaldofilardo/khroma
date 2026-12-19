import type { ReactNode } from 'react';
import Link from 'next/link';
import { AcademyIcon } from './icons';

type PageHeroProps = {
  kicker?: string;
  title: string;
  description?: string;
  pills?: readonly string[];
  /** Sumário com âncoras (manuais de perfil). */
  children?: ReactNode;
};

/** Cabeçalho padrão de toda página do Academy. */
export function PageHero({ kicker, title, description, pills, children }: PageHeroProps) {
  return (
    <header className="border-b border-[var(--academy-border)] bg-[linear-gradient(to_bottom,var(--academy-accent-soft),transparent)] pb-8 pt-8">
      <div className="px-5 sm:px-8 lg:px-12">
        {kicker ? (
          <Link
            href="/academy"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-[var(--academy-accent-text)] hover:underline"
          >
            <AcademyIcon name="arrow-left" className="h-3.5 w-3.5" />
            {kicker}
          </Link>
        ) : null}

        <h1 className="mt-3 max-w-3xl text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>

        {description ? (
          <p className="mt-3 max-w-3xl text-base leading-relaxed text-[var(--academy-text-2)]">{description}</p>
        ) : null}

        {pills && pills.length > 0 ? (
          <ul className="mt-4 flex flex-wrap gap-2">
            {pills.map((pill) => (
              <li key={pill} className="academy-pill academy-pill-accent">
                {pill}
              </li>
            ))}
          </ul>
        ) : null}

        {children ? <div className="mt-6">{children}</div> : null}
      </div>
    </header>
  );
}
