import Link from 'next/link';
import { AcademyIcon } from './icons';
import type { CardData, DefinitionData, FaqData } from '../content/types';

/** Grade de definições (termo → significado). */
export function DefGrid({ title, items }: { title?: string; items: readonly DefinitionData[] }) {
  return (
    <div>
      {title ? (
        <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-[var(--academy-text-3)]">{title}</p>
      ) : null}
      <dl className="grid gap-3 sm:grid-cols-2">
        {items.map((entry, index) => (
          <div key={index} className="academy-card p-4">
            <dt className="text-sm font-semibold text-[var(--academy-text)]">{entry.term}</dt>
            <dd className="mt-1 text-sm leading-relaxed text-[var(--academy-text-2)]">{entry.definition}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** Grade de cards (atalhos, recursos, telas). */
export function Cards({ items }: { items: readonly CardData[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {items.map((card, index) => {
        const body = (
          <>
            {card.icon ? <AcademyIcon name={card.icon} className="h-5 w-5 text-[var(--academy-accent-text)]" /> : null}
            <p className="font-semibold text-[var(--academy-text)]">{card.title}</p>
            <p className="mt-1 text-sm leading-relaxed text-[var(--academy-text-2)]">{card.description}</p>
            {card.href ? (
              <span className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-[var(--academy-accent-text)]">
                Abrir <AcademyIcon name="arrow-right" className="h-4 w-4" />
              </span>
            ) : null}
          </>
        );
        return card.href ? (
          <Link key={index} href={card.href} className="academy-card academy-card-interactive block p-4">
            {body}
          </Link>
        ) : (
          <div key={index} className="academy-card p-4">
            {body}
          </div>
        );
      })}
    </div>
  );
}

/** FAQ em acordeão nativo (`<details>` — sem JS). */
export function Faq({ items }: { items: readonly FaqData[] }) {
  return (
    <div className="space-y-2">
      {items.map((entry, index) => (
        <details key={index} className="academy-card group px-4 py-3">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-[var(--academy-text)]">
            {entry.question}
            <AcademyIcon
              name="chevron-down"
              className="h-4 w-4 flex-none text-[var(--academy-text-3)] transition-transform duration-200 group-open:rotate-180"
            />
          </summary>
          <p className="mt-2 text-sm leading-relaxed text-[var(--academy-text-2)]">{entry.answer}</p>
        </details>
      ))}
    </div>
  );
}
