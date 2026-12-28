'use client';

import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';

/** Cabeçalho do modal: título, descrição e botão de fechar. */
export function ModalHeader({
  title,
  description,
  titleId,
  onClose,
}: {
  readonly title: string;
  readonly description?: string;
  readonly titleId?: string;
  readonly onClose: () => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4 pb-3 border-b border-[var(--color-border-subtle)]">
      <div id={titleId}>
        <Heading as="h3" variant="h3" className="text-base font-semibold">
          {title}
        </Heading>
        {description !== undefined && description.length > 0 && (
          <Text tone="secondary" className="mt-1 text-xs">
            {description}
          </Text>
        )}
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Fechar modal"
        className="inline-flex min-h-9 min-w-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)] p-1 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--color-text-primary)]"
      >
        <svg
          aria-hidden="true"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          strokeWidth="2"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}
