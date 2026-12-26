'use client';

export type ConsolidatedKpiCard = {
  readonly label: string;
  readonly value: string;
  readonly detail: string;
  readonly highlightDanger?: boolean;
};

type Props = {
  readonly cards: readonly ConsolidatedKpiCard[];
};

export function ConsolidatedKpiStrip({ cards }: Props) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
      {cards.map((card) => (
        <div
          key={card.label}
          className="flex flex-col justify-between gap-1 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-4 py-3"
        >
          <span className="text-xs font-medium text-[var(--color-text-secondary)]">
            {card.label}
          </span>
          <span
            className={`text-2xl font-bold tabular-nums leading-tight ${
              card.highlightDanger ? 'text-[var(--status-danger-text)]' : 'text-[var(--color-text-primary)]'
            }`}
          >
            {card.value}
          </span>
          <span className="text-xs text-[var(--color-text-muted)]">
            {card.detail}
          </span>
        </div>
      ))}
    </div>
  );
}
