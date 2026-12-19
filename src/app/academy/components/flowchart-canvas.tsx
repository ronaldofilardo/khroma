import type { DiagramEdgeStyle, ProfileFlowchart } from '../content/flowchart-types';
import { FlowchartMarkers } from './flowchart-markers';
import { FlowchartNodeShape } from './flowchart-node-shape';

const EDGE_COLOR: Record<DiagramEdgeStyle, string> = {
  primary: 'var(--academy-accent-strong)',
  handoff: 'var(--academy-text-3)',
  ok: 'var(--academy-ok)',
  warn: 'var(--academy-warn)',
};

/** Diagrama SVG ortogonal e interativo do fluxograma por perfil. */
export function FlowchartCanvas({
  flowchart,
  selectedNodeId,
  onSelectNode,
}: {
  readonly flowchart: ProfileFlowchart;
  readonly selectedNodeId: string;
  readonly onSelectNode: (nodeId: string) => void;
}) {
  return (
    <svg
      viewBox={`0 0 ${flowchart.viewBoxWidth} ${flowchart.viewBoxHeight}`}
      role="img"
      aria-label={flowchart.title}
      className="h-auto w-full min-w-[680px] select-none"
    >
      <FlowchartMarkers />

      {flowchart.edges.map((edge) => (
        <g key={edge.id}>
          <path
            d={edge.path}
            fill="none"
            stroke={EDGE_COLOR[edge.style]}
            strokeWidth={edge.style === 'primary' ? 1.8 : 1.4}
            strokeDasharray={edge.style === 'handoff' || edge.style === 'warn' ? '6 4' : undefined}
            markerEnd={`url(#fc-arrow-${edge.style})`}
            markerStart={edge.bidirectional ? `url(#fc-arrow-${edge.style})` : undefined}
          />
          {edge.label ? (
            <text x={edge.labelX} y={edge.labelY} textAnchor="middle" fill={EDGE_COLOR[edge.style]} fontSize={11} fontWeight={600}>
              {edge.label}
            </text>
          ) : null}
        </g>
      ))}

      {flowchart.nodes.map((node) => {
        const isSelected = node.id === selectedNodeId;
        const centerX = node.x + node.width / 2;
        const centerY = node.y + node.height / 2;
        return (
          <g
            key={node.id}
            role="button"
            tabIndex={0}
            aria-pressed={isSelected}
            aria-label={node.sublabel ? `${node.label} — ${node.sublabel}` : node.label}
            className="cursor-pointer focus:outline-none"
            onClick={() => onSelectNode(node.id)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onSelectNode(node.id);
              }
            }}
          >
            <FlowchartNodeShape node={node} isSelected={isSelected} />
            <text x={centerX} y={node.sublabel ? centerY - 5 : centerY + 4} textAnchor="middle" fill="var(--academy-text)" fontSize={node.kind === 'decision' ? 11.5 : 13} fontWeight={700}>
              {node.label}
            </text>
            {node.sublabel ? (
              <text x={centerX} y={centerY + 13} textAnchor="middle" fill="var(--academy-text-2)" fontSize={11}>
                {node.sublabel}
              </text>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}
