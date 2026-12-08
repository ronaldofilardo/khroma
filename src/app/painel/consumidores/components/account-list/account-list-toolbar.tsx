'use client';

import clsx from 'clsx';
import { Text } from '@/design-system/typography/text';

interface AccountListToolbarProps {
  readonly term: string;
  readonly pendingOnly: boolean;
  readonly visibleCount: number;
  readonly totalCount: number;
  readonly onTermChange: (term: string) => void;
  readonly onPendingOnlyChange: (pendingOnly: boolean) => void;
}

export function AccountListToolbar({
  term,
  pendingOnly,
  visibleCount,
  totalCount,
  onTermChange,
  onPendingOnlyChange,
}: AccountListToolbarProps) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <input
          type="search"
          value={term}
          onChange={(event) => onTermChange(event.target.value)}
          placeholder="Buscar cliente por nome…"
          aria-label="Buscar cliente por nome"
          className="w-full rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] px-3 py-1.5 text-sm text-[var(--text-primary)] sm:w-64"
        />
        <button
          type="button"
          aria-pressed={pendingOnly}
          onClick={() => onPendingOnlyChange(!pendingOnly)}
          className={clsx(
            'rounded-[var(--radius-md)] border px-3 py-1.5 text-xs font-medium transition-colors',
            pendingOnly
              ? 'border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] text-[var(--status-pending-text)]'
              : 'border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]',
          )}
        >
          Só pendências
        </button>
      </div>
      <Text as="span" variant="caption" tone="muted">
        {visibleCount} de {totalCount} cliente(s)
      </Text>
    </div>
  );
}
