'use client';

import { useState, useEffect, type ReactNode } from 'react';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';

interface ModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly title: string;
  readonly description?: string;
  readonly confirmOnDismiss?: boolean;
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

function ModalDismissConfirm({
  onCancel,
  onConfirm,
}: {
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}) {
  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center rounded-xl bg-[var(--color-surface)]/95 p-6 text-center backdrop-blur-xs">
      <h4 className="text-sm font-bold text-[var(--color-text-primary)]">
        Abandonar cadastro?
      </h4>
      <p className="mt-1 text-xs text-gray-600 max-w-xs">
        Os dados preenchidos serão perdidos. Deseja realmente fechar este formulário?
      </p>
      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="rounded border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
        >
          Continuar editando
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="rounded bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 transition-colors"
        >
          Sim, abandonar
        </button>
      </div>
    </div>
  );
}

function ModalHeader({
  title,
  description,
  onClose,
}: {
  readonly title: string;
  readonly description?: string;
  readonly onClose: () => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4 pb-3 border-b border-[var(--color-border-subtle)]">
      <div>
        <Heading as="h3" variant="h3" className="text-base font-semibold">
          {title}
        </Heading>
        {description !== undefined && description.length > 0 && (
          <Text tone="secondary" className="mt-1 text-xs">
            {description}
          </Text>
        )}
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Fechar modal"
        className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-colors"
      >
        <svg
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          strokeWidth="2"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}

export function Modal({
  isOpen,
  onClose,
  title,
  description,
  confirmOnDismiss = true,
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
      role="dialog"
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
