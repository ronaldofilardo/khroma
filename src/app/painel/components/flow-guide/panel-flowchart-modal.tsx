'use client';

import { type CSSProperties, useEffect, useId, useRef, useState } from 'react';
import { useModalA11y } from '@/design-system/primitives/use-modal-a11y';
import type { ProfileFlowchart } from '@/app/academy/content/flowchart-types';
import { FlowchartCanvas } from '@/app/academy/components/flowchart-canvas';
import { PanelFlowchartFooter } from './panel-flowchart-footer';
import { Heading } from '@/design-system/typography/heading';

const PANEL_FLOWCHART_THEME = {
  '--academy-bg': 'var(--surface-canvas)',
  '--academy-panel': 'var(--surface-card)',
  '--academy-panel-2': 'var(--surface-subtle)',
  '--academy-inset': 'var(--surface-inset)',
  '--academy-border': 'var(--border-default)',
  '--academy-border-strong': 'var(--border-strong)',
  '--academy-text': 'var(--text-primary)',
  '--academy-text-2': 'var(--text-secondary)',
  '--academy-text-3': 'var(--text-muted)',
  '--academy-accent-strong': 'var(--accent-brand)',
  '--academy-accent-soft': 'var(--accent-brand-subtle)',
  '--academy-ok': 'var(--status-active-text)',
  '--academy-warn': 'var(--status-pending-text)',
} as CSSProperties;

type PanelFlowchartModalProps = {
  readonly isOpen: boolean;
  readonly flowchart: ProfileFlowchart;
  readonly manualBaseHref: string;
  readonly hidePanelLinks?: boolean;
  readonly onClose: () => void;
};

/** Modal com o fluxograma SVG completo reaproveitando o canvas do Academy no /painel. */
export function PanelFlowchartModal({
  isOpen,
  flowchart,
  manualBaseHref,
  hidePanelLinks = false,
  onClose,
}: PanelFlowchartModalProps) {
  const [selectedNodeId, setSelectedNodeId] = useState(flowchart.nodes[0]?.id ?? '');
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useEffect(() => {
    setSelectedNodeId(flowchart.nodes[0]?.id ?? '');
  }, [flowchart]);

  useModalA11y({ isOpen, containerRef: panelRef, onEscape: onClose });
  if (!isOpen) return null;

  const selectedNode =
    flowchart.nodes.find((node) => node.id === selectedNodeId) ?? flowchart.nodes[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      style={PANEL_FLOWCHART_THEME}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--surface-scrim)] sm:items-center sm:p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className="flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-t-[var(--radius-lg)] border border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--text-primary)] focus:outline-none sm:rounded-[var(--radius-lg)]"
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[var(--border-default)] px-5 py-4">
          <div className="min-w-0">
            <Heading as="h2" variant="section" id={titleId} className="tracking-tight">{flowchart.title}</Heading>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{flowchart.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar mapa do fluxo"
            className="shrink-0 rounded-[var(--radius-md)] border border-[var(--border-default)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
          >
            Fechar
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-auto overscroll-contain bg-[var(--surface-canvas)] p-4">
          <FlowchartCanvas flowchart={flowchart} selectedNodeId={selectedNodeId} onSelectNode={setSelectedNodeId} />
        </div>

        {selectedNode ? (
          <PanelFlowchartFooter
            node={selectedNode}
            manualBaseHref={manualBaseHref}
            hidePanelLinks={hidePanelLinks}
            onClose={onClose}
          />
        ) : null}
      </div>
    </div>
  );
}
