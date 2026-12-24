'use client';

import { useCallback, useId, useRef, useState, type ReactNode } from 'react';
import { ModalDismissConfirm } from '@/design-system/primitives/modal-dismiss-confirm';
import { ModalHeader } from '@/design-system/primitives/modal-header';
import { useModalA11y } from '@/design-system/primitives/use-modal-a11y';

interface ModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly title: string;
  readonly description?: string;
  readonly confirmOnDismiss?: boolean;
  readonly role?: 'dialog' | 'alertdialog';
  readonly size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '5xl';
  readonly children: ReactNode;
}

const MODAL_SIZE_CLASSES = {
  sm: 'sm:max-w-sm',
  md: 'sm:max-w-md',
  lg: 'sm:max-w-lg',
  xl: 'sm:max-w-xl',
  '2xl': 'sm:max-w-2xl',
  '5xl': 'sm:max-w-5xl',
} as const;

/** <640px: bottom sheet. sm+: diálogo centralizado. Cabeçalho fixo; corpo rola. */
export function Modal({
  isOpen,
  onClose,
  title,
  description,
  confirmOnDismiss = true,
  role = 'dialog',
  size = 'lg',
  children,
}: ModalProps) {
  const [isConfirmingDismiss, setIsConfirmingDismiss] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  const requestDismiss = useCallback(() => {
    if (confirmOnDismiss) {
      setIsConfirmingDismiss(true);
      return;
    }
    onClose();
  }, [confirmOnDismiss, onClose]);

  const handleEscape = useCallback(() => {
    if (isConfirmingDismiss) {
      setIsConfirmingDismiss(false);
      return;
    }
    requestDismiss();
  }, [isConfirmingDismiss, requestDismiss]);

  useModalA11y({ isOpen, containerRef: panelRef, onEscape: handleEscape });

  if (!isOpen) return null;

  const maxWidthClass = MODAL_SIZE_CLASSES[size] ?? MODAL_SIZE_CLASSES.lg;

  return (
    <div
      role={role}
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--surface-scrim)] backdrop-blur-xs sm:items-center sm:p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) requestDismiss();
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className={`khroma-modal-panel relative flex max-h-[90dvh] w-full ${maxWidthClass} flex-col overflow-hidden rounded-t-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] pb-[env(safe-area-inset-bottom)] focus:outline-none sm:rounded-xl sm:pb-0`}
      >
        {isConfirmingDismiss && (
          <ModalDismissConfirm
            onCancel={() => setIsConfirmingDismiss(false)}
            onConfirm={() => {
              setIsConfirmingDismiss(false);
              onClose();
            }}
          />
        )}
        <div className="khroma-modal-header shrink-0 px-6 pt-6">
          <ModalHeader title={title} description={description} titleId={titleId} onClose={requestDismiss} />
        </div>
        <div className="khroma-modal-body min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-6 pt-4">
          {children}
        </div>
      </div>
    </div>
  );
}
