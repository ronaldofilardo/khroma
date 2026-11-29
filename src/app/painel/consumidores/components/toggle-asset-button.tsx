'use client';

import { useState, useActionState, useEffect } from 'react';
import { Button } from '@/design-system/primitives/button';
import { setAssetStatusAction } from '@/app/painel/consumidores/contract-item-link-actions';
import { initialFormState } from '@/lib/form-state';
import type { AssetDto } from '@/app/painel/consumidores/dto';
import { ToggleAssetConfirmDialog } from './toggle-asset-confirm-dialog';

/**
 * Solicitação/cancelamento da licença com confirmação explícita.
 * DESLIGADO -> LIGADO: solicita o boleto da 1ª licença (Etapa 1) — o item entra
 * no faturamento e só é liberado após pagamento informado e confirmado.
 * LIGADO -> DESLIGADO: cancelamento imediato, cessando faturamento e liberação.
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
        aria-label={`${enabling ? 'Solicitar boleto da 1ª licença de' : 'Desativar'} ${asset.description}`}
        className={
          enabling
            ? 'bg-emerald-600 hover:bg-emerald-700 text-white font-medium'
            : 'border-rose-500/40 text-rose-300 hover:bg-rose-500/10 font-medium'
        }
      >
        {enabling ? '✓ Solicitar Boleto (1ª Licença)' : 'Desativar Licença'}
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
