'use client';

import { useState, useCallback } from 'react';
import type { AccountDto } from '@/app/painel/consumidores/dto';

interface DeleteAssetModalState {
  readonly asset: AccountDto['items'][number] | null;
  readonly childCount: number;
  readonly isOpen: boolean;
}

export function useDeleteAssetModal() {
  const [state, setState] = useState<DeleteAssetModalState>({
    asset: null,
    childCount: 0,
    isOpen: false,
  });

  const open = useCallback((asset: AccountDto['items'][number], childCount = 0) => {
    setState({ asset, childCount, isOpen: true });
  }, []);

  const close = useCallback(() => {
    setState({ asset: null, childCount: 0, isOpen: false });
  }, []);

  return {
    asset: state.asset,
    childCount: state.childCount,
    isOpen: state.isOpen,
    open,
    close,
  };
}