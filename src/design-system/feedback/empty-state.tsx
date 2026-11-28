'use client';

import Link from 'next/link';
import { Button } from '@/design-system/primitives/button';

export function EmptyState({
  icon = '📋',
  title,
  description,
  action,
}: {
  readonly icon?: string;
  readonly title: string;
  readonly description?: string;
  readonly action?: {
    readonly label: string;
    readonly href?: string;
    readonly onClick?: () => void;
  };
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--color-border-subtle)] bg-[var(--surface-card)]/50 p-8 text-center sm:p-12">
      <div className="text-3xl mb-3 select-none">{icon}</div>
      <h3 className="text-sm font-bold text-[var(--color-text-primary)]">
        {title}
      </h3>
      {description && (
        <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-[var(--color-text-secondary)]">
          {description}
        </p>
      )}

      {action && (
        <div className="mt-5">
          {action.href ? (
            <Link
              href={action.href}
              className="inline-flex items-center rounded-md bg-[var(--color-primary)] px-4 py-2 text-xs font-semibold text-[var(--color-primary-contrast)] shadow-sm hover:bg-[var(--color-primary-hover)] transition-colors"
            >
              {action.label}
            </Link>
          ) : (
            <Button size="sm" onClick={action.onClick}>
              {action.label}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
