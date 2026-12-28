import type { HTMLAttributes } from 'react';
import clsx from 'clsx';

type CardTone = 'default' | 'subtle' | 'inset';
type CardPadding = 'none' | 'sm' | 'md' | 'lg';

type CardProps = HTMLAttributes<HTMLElement> & {
  readonly as?: 'div' | 'section' | 'article';
  readonly tone?: CardTone;
  readonly padding?: CardPadding;
};

const TONE_CLASS: Readonly<Record<CardTone, string>> = {
  default: 'border-[var(--border-default)] bg-[var(--surface-card)]',
  subtle: 'border-[var(--border-subtle)] bg-[var(--surface-subtle)]',
  inset: 'border-[var(--border-subtle)] bg-[var(--surface-inset)]',
};

const PADDING_CLASS: Readonly<Record<CardPadding, string>> = {
  none: '',
  sm: 'p-[var(--space-3)]',
  md: 'p-[var(--space-4)]',
  lg: 'p-[var(--space-6)]',
};

/** Container canônico plano (Manual KHROMA: moldura 1px, sem sombra). */
export function Card({
  as = 'div',
  tone = 'default',
  padding = 'md',
  className,
  ...rest
}: CardProps) {
  const Tag = as;
  return (
    <Tag
      {...rest}
      className={clsx(
        'rounded-[var(--radius-lg)] border',
        TONE_CLASS[tone],
        PADDING_CLASS[padding],
        className,
      )}
    />
  );
}
