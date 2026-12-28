'use client';

import { useState } from 'react';
import type { ProjectionSummary } from '@/modules/billing/domain/executive-projection-types';
import { formatCompactBrl, formatCurrencyBrl } from './executive-format';
import { Heading } from '@/design-system/typography/heading';

const CHART_W = 680;
const CHART_H = 240;
const PAD_L = 82;
const PAD_R = 20;
const PAD_T = 20;
const PAD_B = 30;

export function SimulatorJCurveChart({
  summary,
}: {
  readonly summary: ProjectionSummary;
}) {
  const [hoverIdx, setHoverIdx] = useState<number>(Math.max(0, summary.points.length - 1));
  const values = summary.points.map((point) => point.cumulativeCashFlow);
  const minVal = Math.min(0, ...values);
  const maxVal = Math.max(100, ...values);
  const range = Math.max(1, maxVal - minVal);
  const plotW = CHART_W - PAD_L - PAD_R;
  const plotH = CHART_H - PAD_T - PAD_B;
  const xAt = (idx: number) => PAD_L + (idx / Math.max(1, summary.points.length - 1)) * plotW;
  const yAt = (val: number) => PAD_T + ((maxVal - val) / range) * plotH;
  const zeroY = yAt(0);
  const linePath = summary.points.map((point, idx) => `${idx === 0 ? 'M' : 'L'}${xAt(idx)},${yAt(point.cumulativeCashFlow)}`).join(' ');
  const areaPath = `${linePath} L${xAt(summary.points.length - 1)},${zeroY} L${xAt(0)},${zeroY} Z`;
  const activePoint = summary.points[Math.min(hoverIdx, summary.points.length - 1)];

  return (
    <section className="flex flex-col gap-3 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <Heading as="h2" variant="section">Curva J — Caixa acumulado</Heading>
          <p className="text-xs text-[var(--text-muted)]">Mostra o vale de capital de giro antes do empate financeiro.</p>
        </div>
        {activePoint ? (
          <div className="flex gap-4 font-mono text-xs tabular-nums">
            <span className="text-[var(--text-secondary)]">Mês {activePoint.month}</span>
            <span className={activePoint.cumulativeCashFlow < 0 ? 'text-[var(--status-danger-text)]' : 'text-[var(--status-active-text)]'}>
              {formatCurrencyBrl(activePoint.cumulativeCashFlow)}
            </span>
          </div>
        ) : null}
      </div>

      <div className="w-full overflow-x-auto">
        <svg viewBox={`0 0 ${CHART_W} ${CHART_H}`} className="h-auto w-full min-w-[420px]" role="img" aria-label="Curva J de fluxo de caixa acumulado da simulação">
          <line x1={PAD_L} x2={CHART_W - PAD_R} y1={zeroY} y2={zeroY} stroke="var(--border-strong)" strokeWidth="1" strokeDasharray="4 4" />
          <text x={PAD_L - 8} y={yAt(maxVal) + 4} textAnchor="end" fontSize="11" fill="var(--text-muted)" className="font-mono tabular-nums">{formatCompactBrl(maxVal)}</text>
          <text x={PAD_L - 8} y={zeroY + 4} textAnchor="end" fontSize="11" fill="var(--text-secondary)" className="font-mono tabular-nums">R$ 0</text>
          {minVal < 0 ? (
            <text x={PAD_L - 8} y={yAt(minVal) + 4} textAnchor="end" fontSize="11" fill="var(--status-danger-text)" className="font-mono tabular-nums">{formatCompactBrl(minVal)}</text>
          ) : null}
          <path d={areaPath} fill="var(--accent-brand)" opacity="0.14" />
          <path d={linePath} fill="none" stroke="var(--accent-brand)" strokeWidth="2.5" strokeLinejoin="round" />
          {summary.breakEvenMonth !== null ? (
            <circle cx={xAt(summary.breakEvenMonth - 1)} cy={yAt(summary.points[summary.breakEvenMonth - 1]?.cumulativeCashFlow ?? 0)} r="5" fill="var(--status-active-text)" />
          ) : null}
          {summary.points.map((point, idx) => (
            <circle
              key={point.month}
              cx={xAt(idx)}
              cy={yAt(point.cumulativeCashFlow)}
              r={idx === hoverIdx ? 4.5 : 8}
              fill={idx === hoverIdx ? 'var(--accent-brand)' : 'transparent'}
              onMouseEnter={() => setHoverIdx(idx)}
              onFocus={() => setHoverIdx(idx)}
              tabIndex={0}
              className="cursor-pointer focus-visible:outline-none"
              aria-label={`Mês ${point.month}: acumulado ${formatCurrencyBrl(point.cumulativeCashFlow)}`}
            />
          ))}
          <text x={PAD_L} y={CHART_H - 8} fontSize="11" fill="var(--text-muted)">Mês 1</text>
          <text x={CHART_W - PAD_R} y={CHART_H - 8} textAnchor="end" fontSize="11" fill="var(--text-muted)">Mês {summary.points.length}</text>
        </svg>
      </div>
    </section>
  );
}
