'use client';

import Link from 'next/link';
import type { DiagramNode } from '@/app/academy/content/flowchart-types';

type FlowStepPopoverProps = {
  readonly step: DiagramNode;
  readonly manualBaseHref: string;
  readonly hidePanelLinks?: boolean;
  readonly onClose: () => void;
};

/** Detalhe acessível da etapa selecionada na faixa horizontal de fluxo. */
export function FlowStepPopover({ step, manualBaseHref, hidePanelLinks = false, onClose }: FlowStepPopoverProps) {
  const manualHref = step.sectionId ? `${manualBaseHref}#${step.sectionId}` : manualBaseHref;

  return (
    <div
      role="region"
      aria-label={`Detalhes da etapa ${step.label}`}
      className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-xs"
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-[var(--text-primary)]">{step.label}</span>
          {step.sublabel ? (
            <span className="text-[var(--text-muted)]">· {step.sublabel}</span>
          ) : null}
        </div>
        <p className="mt-1 leading-relaxed text-[var(--text-secondary)]">{step.summary}</p>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <Link
          href={manualHref}
          className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] px-2.5 py-1 font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-inset)]"
        >
          Ver no manual
        </Link>
        {!hidePanelLinks && step.panelHref ? (
          <Link
            href={step.panelHref}
            className="rounded-[var(--radius-md)] bg-[var(--accent-brand)] px-2.5 py-1 font-semibold text-[var(--accent-brand-contrast)] transition-colors hover:bg-[var(--accent-brand-hover)]"
          >
            Abrir tela
          </Link>
        ) : null}
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar detalhes da etapa"
          className="rounded-[var(--radius-md)] px-2 py-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-inset)] hover:text-[var(--text-primary)]"
        >
          <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
        </button>
      </div>
    </div>
  );
}
