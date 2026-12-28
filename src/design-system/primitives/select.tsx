import type { SelectHTMLAttributes } from 'react';
import clsx from 'clsx';
import { INPUT_CLASS } from '@/design-system/tokens/input';

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  readonly hasError?: boolean;
};

/** Seletor canônico com borda >= 3:1 e estados semânticos (R-12, R-13). */
export function Select({ hasError = false, className, ...rest }: SelectProps) {
  return (
    <select
      {...rest}
      aria-invalid={hasError || rest['aria-invalid'] || undefined}
      className={clsx(
        INPUT_CLASS,
        hasError && 'border-[var(--status-danger-text)]',
        className,
      )}
    />
  );
}
