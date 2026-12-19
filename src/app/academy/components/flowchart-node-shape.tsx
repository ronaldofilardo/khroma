import type { DiagramNode } from '../content/flowchart-types';

/** Renderiza a forma geométrica do nó (losango de decisão, ator tracejado ou retângulo). */
export function FlowchartNodeShape({
  node,
  isSelected,
}: {
  readonly node: DiagramNode;
  readonly isSelected: boolean;
}) {
  const strokeWidth = isSelected ? 2.5 : 1.5;

  if (node.kind === 'decision') {
    const midX = node.x + node.width / 2;
    const midY = node.y + node.height / 2;
    const points = `${midX},${node.y} ${node.x + node.width},${midY} ${midX},${node.y + node.height} ${node.x},${midY}`;
    return (
      <polygon
        points={points}
        fill={isSelected ? 'var(--academy-trust-soft)' : 'var(--academy-panel-2)'}
        stroke="var(--academy-warn)"
        strokeWidth={strokeWidth}
      />
    );
  }

  const stroke =
    node.kind === 'main'
      ? 'var(--academy-accent-strong)'
      : node.kind === 'actor'
        ? 'var(--academy-border-strong)'
        : 'var(--academy-lilas)';
  const fill = isSelected
    ? 'var(--academy-accent-soft)'
    : node.kind === 'actor'
      ? 'var(--academy-inset)'
      : 'var(--academy-panel-2)';

  return (
    <rect
      x={node.x}
      y={node.y}
      width={node.width}
      height={node.height}
      rx={node.kind === 'main' ? 8 : 6}
      fill={fill}
      stroke={stroke}
      strokeWidth={strokeWidth}
      strokeDasharray={node.kind === 'actor' ? '5 3' : undefined}
    />
  );
}
