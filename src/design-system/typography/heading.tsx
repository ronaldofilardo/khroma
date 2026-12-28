import type { ReactNode } from 'react';
import clsx from 'clsx';

type HeadingLevel = 'h1' | 'h2' | 'h3' | 'h4';
type HeadingVariant = 'h1' | 'h2' | 'h3' | 'h4' | 'page' | 'section' | 'card' | 'eyebrow';

type HeadingProps = {
  id?: string;
  as?: HeadingLevel;
  variant?: HeadingVariant;
  children: ReactNode;
  className?: string;
};

const VARIANT_CLASS: Record<HeadingVariant, string> = {
  h1: 'text-3xl font-semibold tracking-tight',
  h2: 'text-2xl font-semibold tracking-tight',
  h3: 'text-lg font-semibold',
  h4: 'text-base font-semibold',
  page: 'text-xl font-bold tracking-tight',
  section: 'text-base font-semibold',
  card: 'text-sm font-semibold',
  eyebrow: 'text-xs font-semibold',
};

/** Título canônico (R-12, R-13). Proibido `<h1>` solto com classe arbitrária. */
export function Heading({ id, as = 'h2', variant = 'h2', children, className }: HeadingProps) {
  const Tag = as;
  return (
    <Tag id={id} className={clsx(VARIANT_CLASS[variant], 'min-w-0 break-words text-balance text-[var(--color-text-primary)]', className)}>
      {children}
    </Tag>
  );
}
