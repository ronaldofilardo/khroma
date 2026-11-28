'use client';

import { useState, useCallback } from 'react';
import type { AccountDto } from '@/app/painel/consumidores/dto';

interface EditAssetModalState {
  readonly asset: AccountDto['items'][number] | null;
  readonly isOpen: boolean;
}

export function useEditAssetModal() {
  const [state, setState] = useState<EditAssetModalState>({
    asset: null,
    isOpen: false,
  });

  const open = useCallback((asset: AccountDto['items'][number]) => {
    setState({ asset, isOpen: true });
  }, []);

  const close = useCallback(() => {
    setState({ asset: null, isOpen: false });
  }, []);

  return {
    asset: state.asset,
    isOpen: state.isOpen,
    open,
    close,
  };
}