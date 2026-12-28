import type { ButtonHTMLAttributes } from 'react';
import clsx from 'clsx';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'solid' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
};

const VARIANT_CLASS = {
  solid:
    'bg-[var(--color-primary)] text-[var(--color-primary-contrast)] hover:bg-[var(--color-primary-hover)] active:opacity-90',
  outline:
    'border border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--color-text-primary)] hover:bg-[var(--color-surface-subtle)] active:bg-[var(--surface-inset)]',
  ghost:
    'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-subtle)] active:bg-[var(--surface-inset)]',
  danger:
    'bg-[var(--status-danger-text)] text-[var(--text-inverse)] hover:opacity-90 active:opacity-80',
} as const;

const SIZE_CLASS = {
  sm: 'px-[var(--space-3)] py-[var(--space-1)] text-sm',
  md: 'px-[var(--space-4)] py-[var(--space-2)] text-base',
  lg: 'px-[var(--space-6)] py-[var(--space-3)] text-base',
} as const;

/** Botão canônico com estados completos (R-12, R-13). */
export function Button({
  type = 'button',
  variant = 'solid',
  size = 'md',
  isLoading = false,
  disabled,
  className,
  ...rest
}: ButtonProps) {
  return (
    <button
      {...rest}
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading || rest['aria-busy'] || undefined}
      className={clsx(
        'inline-flex items-center justify-center rounded-[var(--radius-md)] font-medium transition-colors duration-200',
        'disabled:cursor-not-allowed disabled:opacity-60',
        VARIANT_CLASS[variant],
        SIZE_CLASS[size],
        className,
      )}
    />
  );
}
