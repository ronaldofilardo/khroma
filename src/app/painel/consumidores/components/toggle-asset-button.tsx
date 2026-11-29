'use client';

import { useState, useActionState, useEffect } from 'react';
import { Button } from '@/design-system/primitives/button';
import { setAssetStatusAction } from '@/app/painel/consumidores/contract-item-link-actions';
import { initialFormState } from '@/lib/form-state';
import type { AssetDto } from '@/app/painel/consumidores/dto';
import { ToggleAssetConfirmDialog } from './toggle-asset-confirm-dialog';

/**
 * Liga/desliga do licenciamento com confirmação explícita de cancelamento imediato ou ativação.
 * LIGADO -> DESLIGADO: cancelamento imediato do serviço, cessando faturamento e liberação.
 * DESLIGADO -> LIGADO: ativação do serviço e inclusão no faturamento mensal.
 */
export function ToggleAssetButton({ asset }: { readonly asset: AssetDto }) {
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [state, formAction, pending] = useActionState(setAssetStatusAction, initialFormState);
  const enabling = asset.status === 'DESLIGADO';

  useEffect(() => {
    if (state.ok) {
      const timer = setTimeout(() => {
        setIsConfirmOpen(false);
      }, 1200);
      return () => clearTimeout(timer);
    }
  }, [state.ok]);

  return (
    <>
      <Button
        type="button"
        size="sm"
        variant={enabling ? 'solid' : 'outline'}
        onClick={() => setIsConfirmOpen(true)}
        aria-label={`${enabling ? 'Ativar' : 'Desativar'} licença de ${asset.description}`}
        className={
          enabling
            ? 'bg-emerald-600 hover:bg-emerald-700 text-white font-medium'
            : 'border-rose-500/40 text-rose-300 hover:bg-rose-500/10 font-medium'
        }
      >
        {enabling ? '✓ Ativar Licença' : 'Desativar Licença'}
      </Button>

      {isConfirmOpen && (
        <ToggleAssetConfirmDialog
          asset={asset}
          enabling={enabling}
          state={state}
          pending={pending}
          formAction={formAction}
          onClose={() => setIsConfirmOpen(false)}
        />
      )}
    </>
  );
}
