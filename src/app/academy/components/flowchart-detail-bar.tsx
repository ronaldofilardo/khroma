import Link from 'next/link';
import type { DiagramNode } from '../content/flowchart-types';
import { AcademyIcon } from './icons';

/** Barra fixa no rodapé do modal com detalhes e atalhos do nó selecionado. */
export function FlowchartDetailBar({
  node,
  onJumpToSection,
}: {
  readonly node: DiagramNode;
  readonly onJumpToSection: (sectionId: string) => void;
}) {
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-4 border-t border-[var(--academy-border)] bg-[var(--academy-inset)] px-5 py-3.5">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          {node.actor ? <span className="academy-pill academy-pill-accent">{node.actor}</span> : null}
          <p className="text-sm font-semibold text-[var(--academy-text)]">{node.label}</p>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-[var(--academy-text-2)]">{node.summary}</p>
      </div>

      {node.sectionId || node.panelHref ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {node.sectionId ? (
            <button
              type="button"
              onClick={() => onJumpToSection(node.sectionId ?? '')}
              className="academy-btn academy-btn-ghost !px-3 !py-1.5 !text-xs"
            >
              Ver no manual
            </button>
          ) : null}
          {node.panelHref ? (
            <Link href={node.panelHref} className="academy-btn academy-btn-primary !px-3 !py-1.5 !text-xs">
              Abrir tela
              <AcademyIcon name="arrow-right" className="h-3.5 w-3.5" />
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
