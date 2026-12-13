import type { ComponentProps } from 'react';
import clsx from 'clsx';

type BadgeTone = 'neutral' | 'brand' | 'notice' | 'success' | 'warning' | 'danger';
type BadgeSize = 'xs' | 'sm';

type BadgeProps = ComponentProps<'span'> & {
  readonly tone?: BadgeTone;
  readonly size?: BadgeSize;
};

const TONE_CLASS: Record<BadgeTone, string> = {
  neutral: 'bg-[var(--accent-brand-subtle)] text-[var(--color-text-secondary)] border-[var(--border-default)]',
  brand: 'bg-[var(--accent-brand)] text-[var(--accent-brand-contrast)] border-transparent',
  notice: 'bg-[var(--status-info-surface)] text-[var(--status-info-text)] border-[var(--status-info-border)]',
  success: 'bg-[var(--status-active-surface)] text-[var(--status-active-text)] border-[var(--status-active-border)]',
  warning: 'bg-[var(--status-pending-surface)] text-[var(--status-pending-text)] border-[var(--status-pending-border)]',
  danger: 'bg-[var(--status-danger-surface)] text-[var(--status-danger-text)] border-[var(--status-danger-border)]',
};

const SIZE_CLASS: Record<BadgeSize, string> = {
  xs: 'px-1.5 py-0.5 text-[10px] font-bold',
  sm: 'px-2 py-0.5 text-xs font-semibold',
};

/** Selo de estado/identificação. Usa apenas tokens semânticos (funciona em claro e escuro). */
export function Badge({ tone = 'neutral', size = 'sm', className, ...rest }: BadgeProps) {
  return (
    <span
      {...rest}
      className={clsx(
        'inline-flex items-center rounded border whitespace-nowrap',
        TONE_CLASS[tone],
        SIZE_CLASS[size],
        className,
      )}
    />
  );
}
