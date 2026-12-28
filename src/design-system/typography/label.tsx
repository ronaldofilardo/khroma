import type { ReactNode } from 'react';
import clsx from 'clsx';

type LabelSize = 'sm' | 'xs';
type LabelWeight = 'medium' | 'semibold' | 'bold';

type LabelProps = {
  htmlFor: string;
  children: ReactNode;
  size?: LabelSize;
  weight?: LabelWeight;
  className?: string;
};

const SIZE_CLASS: Record<LabelSize, string> = {
  sm: 'text-sm',
  xs: 'text-xs',
};

const WEIGHT_CLASS: Record<LabelWeight, string> = {
  medium: 'font-medium',
  semibold: 'font-semibold',
  bold: 'font-bold',
};

/** Rótulo de formulário associado ao input (R-13 A11y). */
export function Label({ htmlFor, children, size = 'sm', weight = 'medium', className }: LabelProps) {
  return (
    <label
      htmlFor={htmlFor}
      className={clsx('block', SIZE_CLASS[size], WEIGHT_CLASS[weight], 'text-[var(--color-text-primary)]', className)}
    >
      {children}
    </label>
  );
}
