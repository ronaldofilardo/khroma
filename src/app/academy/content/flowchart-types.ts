/**
 * Tipos puros dos fluxogramas visuais em SVG por perfil do Academy.
 * Separados de `content/types.ts` para respeitar R-03 (≤ 100 linhas).
 */

export type DiagramNodeKind = 'main' | 'actor' | 'decision' | 'branch';

export type DiagramEdgeStyle = 'primary' | 'handoff' | 'ok' | 'warn';

export type DiagramNode = {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly kind: DiagramNodeKind;
  readonly label: string;
  readonly sublabel?: string;
  readonly actor?: string;
  readonly summary: string;
  readonly sectionId?: string;
  readonly panelHref?: string;
};

export type DiagramEdge = {
  readonly id: string;
  readonly path: string;
  readonly style: DiagramEdgeStyle;
  readonly label?: string;
  readonly labelX?: number;
  readonly labelY?: number;
  readonly bidirectional?: boolean;
};

export type ProfileFlowchart = {
  readonly title: string;
  readonly subtitle: string;
  readonly viewBoxWidth: number;
  readonly viewBoxHeight: number;
  readonly nodes: readonly DiagramNode[];
  readonly edges: readonly DiagramEdge[];
};
