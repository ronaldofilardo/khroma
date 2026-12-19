'use client';

import { useCallback, useId, useRef, useState } from 'react';
import { useModalA11y } from '@/design-system/primitives/use-modal-a11y';
import type { ProfileFlowchart } from '../content/flowchart-types';
import { AcademyIcon } from './icons';
import { FlowchartCanvas } from './flowchart-canvas';
import { FlowchartDetailBar } from './flowchart-detail-bar';

/** Botão + modal escuro com mapa visual interativo (SVG) do perfil. */
export function FlowchartModal({ flowchart }: { readonly flowchart: ProfileFlowchart }) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedNodeId, setSelectedNodeId] = useState(flowchart.nodes[0]?.id ?? '');
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  const closeModal = useCallback(() => {
    setIsOpen(false);
  }, []);

  useModalA11y({ isOpen, containerRef: panelRef, onEscape: closeModal });

  const jumpToSection = useCallback((sectionId: string) => {
    setIsOpen(false);
    // Aguarda cleanup de useModalA11y (overflow + previousFocus) antes de rolar.
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        const targetElement = document.getElementById(sectionId);
        if (!targetElement) return;
        window.history.replaceState(null, '', `#${sectionId}`);
        targetElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }, []);

  const selectedNode = flowchart.nodes.find((node) => node.id === selectedNodeId) ?? flowchart.nodes[0];

  return (
    <>
      <button type="button" onClick={() => setIsOpen(true)} className="academy-btn academy-btn-primary">
        <AcademyIcon name="split" className="h-4 w-4" />
        Ver fluxograma do perfil
      </button>

      {isOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className="fixed inset-0 z-[60] flex items-end justify-center bg-[var(--academy-scrim)] sm:items-center sm:p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div
            ref={panelRef}
            tabIndex={-1}
            className="flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-t-[var(--academy-radius-lg)] border border-[var(--academy-border-strong)] bg-[var(--academy-panel)] text-[var(--academy-text)] focus:outline-none sm:rounded-[var(--academy-radius-lg)]"
          >
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[var(--academy-border)] px-5 py-4">
              <div className="min-w-0">
                <h2 id={titleId} className="text-lg font-semibold tracking-tight">{flowchart.title}</h2>
                <p className="mt-0.5 text-sm text-[var(--academy-text-2)]">{flowchart.subtitle}</p>
                <div className="mt-2 flex flex-wrap gap-3 text-xs text-[var(--academy-text-2)]">
                  <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-xs border border-[var(--academy-accent-strong)] bg-[var(--academy-accent-soft)]" />Fluxo principal</span>
                  <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-xs border border-dashed border-[var(--academy-border-strong)] bg-[var(--academy-inset)]" />Outro ator / efeito</span>
                  <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rotate-45 border border-[var(--academy-warn)] bg-[var(--academy-panel-2)]" />Decisão</span>
                </div>
              </div>
              <button type="button" onClick={closeModal} aria-label="Fechar fluxograma" className="academy-btn academy-btn-ghost shrink-0 !px-2 !py-1.5">
                <AcademyIcon name="x" className="h-5 w-5" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-auto overscroll-contain bg-[var(--academy-bg)] p-4">
              <FlowchartCanvas flowchart={flowchart} selectedNodeId={selectedNodeId} onSelectNode={setSelectedNodeId} />
            </div>

            {selectedNode ? <FlowchartDetailBar node={selectedNode} onJumpToSection={jumpToSection} /> : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
