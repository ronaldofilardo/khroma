import type { InputHTMLAttributes } from 'react';
import clsx from 'clsx';
import { INPUT_CLASS } from '@/design-system/tokens/input';

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  readonly hasError?: boolean;
};

/** Campo de entrada canônico com estados de erro e desabilitado (R-12, R-13). */
export function Input({ hasError = false, className, ...rest }: InputProps) {
  return (
    <input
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
