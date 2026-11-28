import type { ReactNode } from 'react';
import clsx from 'clsx';

type LabelProps = {
  htmlFor: string;
  children: ReactNode;
  className?: string;
};

/** Rótulo de formulário associado ao input (R-13 A11y). */
export function Label({ htmlFor, children, className }: LabelProps) {
  return (
    <label
      htmlFor={htmlFor}
      className={clsx('block text-sm font-medium text-[var(--color-text-primary)]', className)}
    >
      {children}
    </label>
  );
}
