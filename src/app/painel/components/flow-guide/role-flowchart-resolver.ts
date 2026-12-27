import type { DiagramNode, ProfileFlowchart } from '@/app/academy/content/flowchart-types';
import { COORDENADOR_FLOWCHART } from '@/app/academy/content/flowcharts/coordenador';
import { FUNCIONARIO_FLOWCHART } from '@/app/academy/content/flowcharts/funcionario';
import { GESTOR_FLOWCHART } from '@/app/academy/content/flowcharts/gestor';
import { INTEGRADOR_FLOWCHART } from '@/app/academy/content/flowcharts/integrador';

export type FlowchartViewData = {
  readonly flowchart: ProfileFlowchart;
  readonly manualBaseHref: string;
  readonly stripSteps: readonly DiagramNode[];
};

export type PanelFlowGuide = FlowchartViewData & {
  readonly storageKey: string;
  readonly referenceLabel?: string;
  readonly referenceView?: FlowchartViewData;
};

type RoleEntry = {
  readonly flowchart: ProfileFlowchart;
  readonly manualBaseHref: string;
  readonly supportsIntegratorReference?: boolean;
};

const FLOWCHART_BY_ROLE: Readonly<Record<string, RoleEntry>> = {
  GESTOR: { flowchart: GESTOR_FLOWCHART, manualBaseHref: '/academy/gestor', supportsIntegratorReference: true },
  INTEGRADOR: { flowchart: INTEGRADOR_FLOWCHART, manualBaseHref: '/academy/integrador' },
  COORDENADOR: { flowchart: COORDENADOR_FLOWCHART, manualBaseHref: '/academy/coordenador', supportsIntegratorReference: true },
  FUNCIONARIO: { flowchart: FUNCIONARIO_FLOWCHART, manualBaseHref: '/academy/funcionario' },
};

export function extractStripSteps(flowchart: ProfileFlowchart): readonly DiagramNode[] {
  return flowchart.nodes.filter((node) => node.kind === 'main' || node.kind === 'branch');
}

export function getFlowGuideStorageKey(userId: string, role: string): string {
  return `khroma:flow-strip:hidden:${userId}:${role}`;
}

export function resolvePanelFlowGuide(role: string, userId: string): PanelFlowGuide | null {
  const entry = FLOWCHART_BY_ROLE[role];
  if (!entry) return null;

  const baseGuide: PanelFlowGuide = {
    flowchart: entry.flowchart,
    manualBaseHref: entry.manualBaseHref,
    stripSteps: extractStripSteps(entry.flowchart),
    storageKey: getFlowGuideStorageKey(userId, role),
  };

  if (!entry.supportsIntegratorReference) return baseGuide;

  return {
    ...baseGuide,
    referenceLabel: 'Fluxo do integrador',
    referenceView: {
      flowchart: INTEGRADOR_FLOWCHART,
      manualBaseHref: '/academy/integrador',
      stripSteps: extractStripSteps(INTEGRADOR_FLOWCHART),
    },
  };
}
