/** Marcadores de ponta de seta do fluxograma SVG (paleta `--academy-*`). */
export function FlowchartMarkers() {
  return (
    <defs>
      <marker id="fc-arrow-primary" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
        <path d="M 0 1 L 7 4 L 0 7 z" fill="var(--academy-accent-strong)" />
      </marker>
      <marker id="fc-arrow-handoff" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto-start-reverse">
        <path d="M 0 1 L 7 4 L 0 7 z" fill="var(--academy-text-3)" />
      </marker>
      <marker id="fc-arrow-ok" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
        <path d="M 0 1 L 7 4 L 0 7 z" fill="var(--academy-ok)" />
      </marker>
      <marker id="fc-arrow-warn" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
        <path d="M 0 1 L 7 4 L 0 7 z" fill="var(--academy-warn)" />
      </marker>
    </defs>
  );
}
