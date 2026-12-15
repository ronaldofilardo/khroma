'use client';

import { useState, useCallback } from 'react';
import { Button } from '@/design-system/primitives/button';
import type { AssetDto } from '@/app/painel/consumidores/dto';
import type { AssetStatus } from '@/modules/contracts/domain/contracts-rules';
import { resolveNextAssetStatus } from './toggle-asset-modal-state';
import { ToggleAssetConfirmDialog } from './toggle-asset-confirm-dialog';

/**
 * Liga/desliga o ativo com confirmação explícita.
 * DESLIGADO -> LIGADO: o item entra no faturamento aguardando o 1º boleto
 * (gerado depois, no card da conta) e só é liberado após o pagamento.
 * LIGADO -> DESLIGADO: cancelamento imediato, cessando faturamento e liberação.
 */
export function ToggleAssetButton({ asset }: { readonly asset: AssetDto }) {
  const [confirmTarget, setConfirmTarget] = useState<AssetStatus | null>(null);
  const enabling = asset.status === 'DESLIGADO';
  const closeConfirm = useCallback(() => setConfirmTarget(null), []);

  return (
    <>
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={() => setConfirmTarget(resolveNextAssetStatus(asset.status))}
        aria-label={`${enabling ? 'Solicitar boleto da 1ª licença de' : 'Desativar'} ${asset.description}`}
        className={
          enabling
            ? 'border-[var(--status-info-border)] text-[var(--status-info-text)] hover:bg-[var(--status-info-surface)] font-medium'
            : 'border-[var(--status-danger-border)] text-[var(--status-danger-text)] hover:bg-[var(--status-danger-surface)] font-medium'
        }
      >
        {enabling ? 'Solicitar 1º Boleto' : 'Desativar Licença'}
      </Button>

      {confirmTarget !== null && (
        <ToggleAssetConfirmDialog
          asset={asset}
          targetStatus={confirmTarget}
          onClose={closeConfirm}
        />
      )}
    </>
  );
}
