'use client';

import type { FC } from 'react';
import { Modal } from '@/design-system/primitives/modal';
import type { ModalBaseProps } from '@/app/painel/consumidores/types/account-card-props';

export const ModalBase: FC<ModalBaseProps & { readonly role?: 'dialog' | 'alertdialog'; readonly confirmOnDismiss?: boolean }> = ({
  isOpen,
  onClose,
  title,
  description,
  size = 'md',
  role,
  confirmOnDismiss,
  children,
  footer,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      description={description}
      size={size}
      role={role}
      confirmOnDismiss={confirmOnDismiss}
    >
      <div className="flex flex-col gap-4">
        {children}
        {footer && (
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[var(--border-default)]">
            {footer}
          </div>
        )}
      </div>
    </Modal>
  );
};