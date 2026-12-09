'use client';

import { useState, useEffect, type ReactNode } from 'react';
import { ModalDismissConfirm } from '@/design-system/primitives/modal-dismiss-confirm';
import { ModalHeader } from '@/design-system/primitives/modal-header';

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
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  '2xl': 'max-w-2xl',
  '5xl': 'max-w-5xl',
} as const;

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

  const requestDismiss = () => {
    if (confirmOnDismiss) {
      setIsConfirmingDismiss(true);
      return;
    }
    onClose();
  };

  useEffect(() => {
    if (!isOpen) {
      setIsConfirmingDismiss(false);
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (isConfirmingDismiss) {
          setIsConfirmingDismiss(false);
        } else {
          requestDismiss();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  if (!isOpen) {
    return null;
  }

  const maxWidthClass = MODAL_SIZE_CLASSES[size] ?? MODAL_SIZE_CLASSES.lg;

  return (
    <div
      role={role}
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          requestDismiss();
        }
      }}
    >
      <div
        className={`relative w-full ${maxWidthClass} max-h-[90vh] overflow-y-auto rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6 shadow-2xl`}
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

        <ModalHeader title={title} description={description} onClose={requestDismiss} />

        <div className="pt-4">{children}</div>
      </div>
    </div>
  );
}
