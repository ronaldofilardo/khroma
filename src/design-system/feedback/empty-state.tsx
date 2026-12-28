'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { Button } from '@/design-system/primitives/button';
import { KhromaIconCircle } from '@/design-system/primitives/khroma-icon-circle';
import { Heading } from '@/design-system/typography/heading';

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  readonly icon?: ReactNode;
  readonly title: string;
  readonly description?: string;
  readonly action?: {
    readonly label: string;
    readonly href?: string;
    readonly onClick?: () => void;
  };
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-default)] bg-[var(--surface-card)] p-8 text-center sm:p-12">
      <KhromaIconCircle size="lg" className="mb-3">
        {icon ?? (
          <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        )}
      </KhromaIconCircle>
      <Heading as="h3" variant="card" className="font-bold">{title}</Heading>
      {description && (
        <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-[var(--text-secondary)]">
          {description}
        </p>
      )}

      {action && (
        <div className="mt-5">
          {action.href ? (
            <Link
              href={action.href}
              className="inline-flex items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-[var(--space-3)] py-[var(--space-1)] text-sm font-medium text-[var(--color-primary-contrast)] transition-colors hover:bg-[var(--color-primary-hover)]"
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
