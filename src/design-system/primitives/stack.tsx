import type { ReactNode } from 'react';
import clsx from 'clsx';

type StackProps = {
  gap?: 'sm' | 'md' | 'lg';
  align?: 'start' | 'center' | 'end';
  children: ReactNode;
  className?: string;
  as?: 'div' | 'section' | 'main' | 'header' | 'footer';
};

const GAP_CLASS = {
  sm: 'gap-[var(--space-2)]',
  md: 'gap-[var(--space-4)]',
  lg: 'gap-[var(--space-6)]',
} as const;

const ALIGN_CLASS = {
  start: 'items-start',
  center: 'items-center',
  end: 'items-end',
} as const;

/** Alinhamento vertical com gap de token (R-12). */
export function Stack({ gap = 'md', align = 'start', children, className, as = 'div' }: StackProps) {
  const Tag = as;
  return (
    <Tag className={clsx('flex flex-col', GAP_CLASS[gap], ALIGN_CLASS[align], className)}>
      {children}
    </Tag>
  );
}
