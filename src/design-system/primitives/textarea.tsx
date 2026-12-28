import type { TextareaHTMLAttributes } from 'react';
import clsx from 'clsx';
import { INPUT_CLASS } from '@/design-system/tokens/input';

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  readonly hasError?: boolean;
};

/** Área de texto canônica alinhada a Input/Select (R-12, R-13). */
export function Textarea({ hasError = false, className, ...rest }: TextareaProps) {
  return (
    <textarea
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
