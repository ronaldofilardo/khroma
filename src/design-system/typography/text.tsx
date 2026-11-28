import type { ReactNode } from 'react';
import clsx from 'clsx';

type TextVariant = 'body' | 'body-small' | 'caption';
type TextTone = 'primary' | 'secondary' | 'muted' | 'error';

type TextProps = {
  variant?: TextVariant;
  tone?: TextTone;
  children: ReactNode;
  className?: string;
  as?: 'p' | 'span' | 'div';
};

const VARIANT_CLASS: Record<TextVariant, string> = {
  body: 'text-base leading-relaxed',
  'body-small': 'text-sm leading-relaxed',
  caption: 'text-xs leading-normal',
};

const TONE_CLASS: Record<TextTone, string> = {
  primary: 'text-[var(--color-text-primary)]',
  secondary: 'text-[var(--color-text-secondary)]',
  muted: 'text-[var(--color-text-muted)]',
  error: 'text-[var(--color-feedback-error)]',
};

/** Corpo de texto canônico (R-12). */
export function Text({ variant = 'body', tone = 'primary', children, className, as = 'p' }: TextProps) {
  const Tag = as;
  return (
    <Tag className={clsx(VARIANT_CLASS[variant], TONE_CLASS[tone], className)}>{children}</Tag>
  );
}
