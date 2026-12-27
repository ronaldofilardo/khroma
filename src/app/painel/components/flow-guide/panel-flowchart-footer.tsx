import Link from 'next/link';
import type { DiagramNode } from '@/app/academy/content/flowchart-types';

type PanelFlowchartFooterProps = {
  readonly node: DiagramNode;
  readonly manualBaseHref: string;
  readonly hidePanelLinks?: boolean;
  readonly onClose: () => void;
};

/** Rodapé do modal SVG no /painel com resumo e atalhos da etapa selecionada. */
export function PanelFlowchartFooter({ node, manualBaseHref, hidePanelLinks = false, onClose }: PanelFlowchartFooterProps) {
  const manualHref = node.sectionId ? `${manualBaseHref}#${node.sectionId}` : manualBaseHref;

  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[var(--border-default)] bg-[var(--surface-subtle)] px-5 py-3 text-xs">
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-[var(--text-primary)]">{node.label}</p>
        <p className="mt-0.5 text-[var(--text-secondary)]">{node.summary}</p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Link
          href={manualHref}
          className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] px-3 py-1.5 font-medium text-[var(--text-primary)] hover:bg-[var(--surface-inset)]"
        >
          Ver no manual
        </Link>
        {!hidePanelLinks && node.panelHref ? (
          <Link
            href={node.panelHref}
            onClick={onClose}
            className="rounded-[var(--radius-md)] bg-[var(--accent-brand)] px-3 py-1.5 font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)]"
          >
            Abrir tela
          </Link>
        ) : null}
      </div>
    </div>
  );
}
