import type { ReactNode } from 'react';
import clsx from 'clsx';

type CircleSize = 'sm' | 'md' | 'lg';

type KhromaIconCircleProps = {
  readonly children: ReactNode;
  readonly size?: CircleSize;
  readonly className?: string;
};

const SIZE_CLASS: Record<CircleSize, string> = {
  sm: 'h-7 w-7',
  md: 'h-9 w-9',
  lg: 'h-11 w-11',
};

/** Container circular de moldura 1px para ícones em traço fino (Manual KHROMA). */
export function KhromaIconCircle({
  children,
  size = 'md',
  className,
}: KhromaIconCircleProps) {
  return (
    <span
      aria-hidden="true"
      className={clsx(
        'inline-flex shrink-0 items-center justify-center rounded-full border border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--text-primary)]',
        SIZE_CLASS[size],
        className,
      )}
    >
      {children}
    </span>
  );
}
