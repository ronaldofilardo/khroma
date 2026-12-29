import type { ReactNode } from 'react';
import { ToastProvider } from '@/design-system/feedback/toast-context';
import { ToastContainer } from '@/design-system/feedback/toast-container';

type OperationalShellProps = {
  readonly header: ReactNode;
  readonly footer?: ReactNode;
  readonly modal?: ReactNode;
  readonly maxWidthClass?: string;
  readonly children: ReactNode;
};

export function OperationalShell({
  header,
  footer,
  modal,
  maxWidthClass = 'max-w-4xl',
  children,
}: OperationalShellProps) {
  return (
    <ToastProvider>
      <div className="flex min-h-dvh flex-col bg-[var(--surface-canvas)]">
        {header}
        <main className={`mx-auto w-full ${maxWidthClass} flex-1 p-4 md:p-6`}>
          {children}
        </main>
        {footer}
      </div>
      {modal}
      <ToastContainer />
    </ToastProvider>
  );
}
