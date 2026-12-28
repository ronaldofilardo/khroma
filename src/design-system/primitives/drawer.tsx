'use client';

import { useId, useRef, type ReactNode } from 'react';
import { Button } from '@/design-system/primitives/button';
import { useModalA11y } from '@/design-system/primitives/use-modal-a11y';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';

type DrawerSize = 'lg' | '2xl' | '4xl';

const SIZE_CLASS: Readonly<Record<DrawerSize, string>> = {
  lg: 'max-w-lg',
  '2xl': 'max-w-2xl',
  '4xl': 'max-w-4xl',
};

type DrawerProps = {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly title: string;
  readonly subtitle?: string;
  readonly titleMono?: boolean;
  readonly size?: DrawerSize;
  readonly closeLabel?: string;
  readonly children: ReactNode;
};

/** Painel lateral canônico (R-12, R-13, R-29): focus trap, Escape, scrim semântico e safe-area. */
export function Drawer({
  isOpen,
  onClose,
  title,
  subtitle,
  titleMono = false,
  size = '2xl',
  closeLabel = 'Fechar',
  children,
}: DrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useModalA11y({ isOpen, containerRef: panelRef, onEscape: onClose });

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-50 flex justify-end bg-[var(--surface-scrim)]"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className={`flex h-dvh w-full ${SIZE_CLASS[size]} flex-col border-l border-[var(--border-default)] bg-[var(--surface-overlay)] pb-[env(safe-area-inset-bottom)] focus:outline-none`}
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-4">
          <div id={titleId} className="min-w-0">
            <Heading as="h2" variant="h4" className={`truncate ${titleMono ? 'font-mono' : ''}`}>
              {title}
            </Heading>
            {subtitle && (
              <Text variant="caption" tone="secondary" className="truncate">
                {subtitle}
              </Text>
            )}
          </div>
          <Button type="button" variant="outline" size="sm" onClick={onClose} aria-label={closeLabel}>
            Fechar
          </Button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5">{children}</div>
      </div>
    </div>
  );
}
