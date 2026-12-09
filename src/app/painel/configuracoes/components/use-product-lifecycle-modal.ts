'use client';

import { useState } from 'react';
import type { ProductDto } from '@/app/painel/configuracoes/dto';
import type { ProductLifecycleMode } from './product-confirm-step-body';

type PendingLifecycleAction = {
  readonly mode: ProductLifecycleMode;
  readonly product: ProductDto;
} | null;

/** Controla o modal de dupla confirmação de inativação/ativação ou exclusão de produto. */
export function useProductLifecycleModal() {
  const [pendingAction, setPendingAction] = useState<PendingLifecycleAction>(null);

  return {
    pendingAction,
    openToggleActive: (product: ProductDto) =>
      setPendingAction({ mode: 'toggle-active', product }),
    openDelete: (product: ProductDto) => setPendingAction({ mode: 'delete', product }),
    closeLifecycleModal: () => setPendingAction(null),
  };
}
