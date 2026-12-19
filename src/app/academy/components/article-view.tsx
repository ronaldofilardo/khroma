import Link from 'next/link';
import type { AcademyPage } from '../content/types';
import type { ProfileFlowchart } from '../content/flowchart-types';
import { PageHero } from './page-hero';
import { Section } from './blocks-text';
import { BlockRenderer } from './block-renderer';
import { FlowchartModal } from './flowchart-modal';
import { AcademyIcon } from './icons';

/** Visualização padrão de manual por perfil ou página de recurso. */
export function ArticleView({
  page,
  flowchart,
}: {
  page: AcademyPage;
  flowchart?: ProfileFlowchart;
}) {
  return (
    <>
      <PageHero kicker="Academy" title={page.title} description={page.description} pills={page.pills}>
        {flowchart ? (
          <div className="mb-4">
            <FlowchartModal flowchart={flowchart} />
          </div>
        ) : null}
        {page.kind === 'profile' && page.sections.length > 1 ? (
          <nav aria-label="Sumário do manual">
            <p className="mb-2 text-[0.6875rem] font-bold uppercase tracking-[0.08em] text-[var(--academy-text-3)]">
              Nesta página
            </p>
            <ul className="grid gap-1.5 sm:grid-cols-2 xl:grid-cols-3">
              {page.sections.map((section, index) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className="flex items-center gap-2 rounded-[var(--academy-radius-sm)] px-2 py-1.5 text-sm text-[var(--academy-text-2)] transition-colors hover:bg-[var(--academy-panel-2)] hover:text-[var(--academy-text)]"
                  >
                    <span className="font-mono text-xs text-[var(--academy-text-3)]">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    {section.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
      </PageHero>

      <article className="max-w-4xl space-y-10 px-5 py-10 sm:px-8 lg:px-12">
        {page.kind === 'profile' && page.summary ? (
          <div className="academy-card academy-rise border-l-2 border-l-[var(--academy-accent)] p-5">
            <p className="flex items-center gap-2 text-sm font-semibold text-[var(--academy-text)]">
              <AcademyIcon name="help" className="h-4 w-4 text-[var(--academy-accent-text)]" />
              Em uma frase
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[var(--academy-text-2)]">{page.summary}</p>
          </div>
        ) : null}

        {page.sections.map((section) => (
          <Section key={section.id} id={section.id} title={section.title}>
            {section.blocks.map((block, index) => (
              <BlockRenderer key={index} block={block} />
            ))}
          </Section>
        ))}

        <footer className="border-t border-[var(--academy-border)] pt-6">
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <Link href="/academy" className="inline-flex items-center gap-1.5 text-[var(--academy-accent-text)] hover:underline">
              <AcademyIcon name="arrow-left" className="h-4 w-4" />
              Voltar ao Academy
            </Link>
            <Link href="/painel" className="academy-btn academy-btn-primary">
              <AcademyIcon name="arrow-right" className="h-4 w-4" />
              Ir para o sistema
            </Link>
          </div>
        </footer>
      </article>
    </>
  );
}
