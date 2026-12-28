import type { ButtonHTMLAttributes, ReactNode } from 'react';
import clsx from 'clsx';

type IconButtonVariant = 'outline' | 'ghost';

type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label' | 'children'> & {
  readonly 'aria-label': string;
  readonly variant?: IconButtonVariant;
  readonly children: ReactNode;
};

const VARIANT_CLASS: Readonly<Record<IconButtonVariant, string>> = {
  outline:
    'border border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]',
  ghost:
    'text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]',
};

/** Botão exclusivamente iconográfico: exige `aria-label` obrigatório em TypeScript (R-13). */
export function IconButton({
  type = 'button',
  variant = 'ghost',
  className,
  children,
  ...rest
}: IconButtonProps) {
  return (
    <button
      {...rest}
      type={type}
      className={clsx(
        'inline-flex min-h-9 min-w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] transition-colors',
        'disabled:cursor-not-allowed disabled:opacity-60 active:bg-[var(--surface-inset)]',
        VARIANT_CLASS[variant],
        className,
      )}
    >
      {children}
    </button>
  );
}
