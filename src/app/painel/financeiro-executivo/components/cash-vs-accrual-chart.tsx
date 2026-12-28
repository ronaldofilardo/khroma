'use client';

import { useState } from 'react';
import type { ExecutiveCashAccrualPoint } from '@/modules/billing/server/executive-dashboard-types';
import { formatCompactBrl, formatCurrencyBrl, formatShortPeriod } from './executive-format';
import { Heading } from '@/design-system/typography/heading';

const SVG_WIDTH = 560;
const SVG_HEIGHT = 220;
const PAD_LEFT = 56;
const PAD_BOTTOM = 30;
const PAD_TOP = 16;

export function CashVsAccrualChart({
  points,
}: {
  readonly points: readonly ExecutiveCashAccrualPoint[];
}) {
  const [selectedIndex, setSelectedIndex] = useState<number>(Math.max(0, points.length - 1));
  const hasValues = points.some((entry) => entry.billedPrincipal > 0 || entry.cashReceived > 0);
  const yTicks = hasValues ? [0, 0.5, 1] : [0];
  const maxValue = Math.max(
    1,
    ...points.flatMap((entry) => [entry.billedPrincipal, entry.cashReceived]),
  );
  const plotWidth = SVG_WIDTH - PAD_LEFT - 16;
  const plotHeight = SVG_HEIGHT - PAD_TOP - PAD_BOTTOM;
  const groupWidth = plotWidth / Math.max(1, points.length);
  const barWidth = Math.max(8, Math.min(22, groupWidth * 0.28));
  const activePoint = points[selectedIndex] ?? points[points.length - 1];

  return (
    <section className="flex flex-col gap-3 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <Heading as="h2" variant="section">Competência vs. caixa</Heading>
          <p className="text-xs text-[var(--text-muted)]">Principal faturado comparado ao que foi quitado.</p>
        </div>
        {activePoint ? (
          <div className="flex gap-4 font-mono text-xs tabular-nums">
            <span className="text-[var(--accent-trust)]">Faturado: {formatCurrencyBrl(activePoint.billedPrincipal)}</span>
            <span className="text-[var(--accent-brand-text)]">Caixa: {formatCurrencyBrl(activePoint.cashReceived)}</span>
          </div>
        ) : null}
      </div>

      <div className="w-full overflow-x-auto">
        <svg viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`} className="h-auto w-full min-w-[360px]" role="img" aria-label="Gráfico de barras comparando faturado e caixa nos últimos meses">
          {yTicks.map((ratio) => {
            const yPos = PAD_TOP + plotHeight * (1 - ratio);
            return (
              <g key={ratio}>
                <line x1={PAD_LEFT} x2={SVG_WIDTH - 12} y1={yPos} y2={yPos} stroke="var(--border-subtle)" strokeWidth="1" />
                <text x={PAD_LEFT - 8} y={yPos + 4} textAnchor="end" fontSize="10" fill="var(--text-muted)" className="font-mono tabular-nums">
                  {formatCompactBrl(maxValue * ratio)}
                </text>
              </g>
            );
          })}
          {points.map((entry, idx) => {
            const centerX = PAD_LEFT + groupWidth * idx + groupWidth / 2;
            const billedH = (entry.billedPrincipal / maxValue) * plotHeight;
            const cashH = (entry.cashReceived / maxValue) * plotHeight;
            const isSelected = idx === selectedIndex;
            return (
              <g
                key={entry.period}
                onMouseEnter={() => setSelectedIndex(idx)}
                onFocus={() => setSelectedIndex(idx)}
                tabIndex={0}
                className="cursor-pointer focus-visible:outline-none"
                aria-label={`${formatShortPeriod(entry.period)}: faturado ${formatCurrencyBrl(entry.billedPrincipal)}, caixa ${formatCurrencyBrl(entry.cashReceived)}`}
              >
                <rect x={centerX - barWidth - 2} y={PAD_TOP + plotHeight - billedH} width={barWidth} height={Math.max(2, billedH)} rx="2" fill="var(--accent-trust)" opacity={isSelected ? 1 : 0.72} />
                <rect x={centerX + 2} y={PAD_TOP + plotHeight - cashH} width={barWidth} height={Math.max(2, cashH)} rx="2" fill="var(--accent-brand)" opacity={isSelected ? 1 : 0.78} />
                <text x={centerX} y={SVG_HEIGHT - 8} textAnchor="middle" fontSize="11" fill={isSelected ? 'var(--text-primary)' : 'var(--text-muted)'} fontWeight={isSelected ? 600 : 400}>
                  {formatShortPeriod(entry.period)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
}
