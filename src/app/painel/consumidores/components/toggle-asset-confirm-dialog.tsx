'use client';

import { useActionState, useEffect } from 'react';
import { Button } from '@/design-system/primitives/button';
import { Modal } from '@/design-system/primitives/modal';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { setAssetStatusAction } from '@/app/painel/consumidores/contract-item-link-actions';
import { requestServiceFirstBoletoAction } from '@/app/painel/consumidores/activation-boleto-actions';
import { initialFormState } from '@/lib/form-state';
import type { AssetDto } from '@/app/painel/consumidores/dto';
import type { AssetStatus } from '@/modules/contracts/domain/contracts-rules';
import { AssetSummaryCard, ConsequenceNotice } from './asset-summary-card';
import {
  isConfirmSubmitDisabled,
  isEnablingTarget,
  resolveConfirmButtonLabel,
} from './toggle-asset-modal-state';

/** Modal de confirmação com envio do formulário de status do ativo. */
export function ToggleAssetConfirmDialog({
  asset,
  targetStatus,
  onClose,
}: {
  readonly asset: AssetDto;
  readonly targetStatus: AssetStatus;
  readonly onClose: () => void;
}) {
  const enabling = isEnablingTarget(targetStatus);
  const [state, formAction, pending] = useActionState(
    enabling ? requestServiceFirstBoletoAction : setAssetStatusAction,
    initialFormState,
  );
  const submitDisabled = isConfirmSubmitDisabled(pending, state.ok);

  useEffect(() => {
    if (!state.ok) return;
    const timer = setTimeout(onClose, 1200);
    return () => clearTimeout(timer);
  }, [state.ok, onClose]);

  return (
    <Modal
      isOpen
      onClose={() => !pending && onClose()}
      title={
        enabling ? 'Solicitar 1º Boleto (Licença + Comodato)' : '⚠️ Confirmar Cancelamento Imediato de Serviço'
      }
      description={
        enabling
          ? `Solicita ao SUPORTE o 1º boleto de "${asset.description}" (inclui a 1ª parcela do comodato do equipamento vinculado, se aplicável). A licença só será ativada pelo SUPORTE após confirmação do pagamento.`
          : `Atenção: o cancelamento do serviço tem efeito imediato.`
      }
      size="md"
    >
      <form action={formAction} className="flex flex-col gap-4">
        <input type="hidden" name="itemId" value={asset.id} />
        <input type="hidden" name="status" value={targetStatus} />

        <AssetSummaryCard asset={asset} />
        <ConsequenceNotice asset={asset} enabling={enabling} />

        <FormFeedback ok={state.ok} message={state.message} />

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--border-default)]">
          <Button type="button" variant="outline" onClick={onClose} disabled={pending}>
            Voltar / Manter como está
          </Button>
          <Button
            type="submit"
            disabled={submitDisabled}
            className={
              enabling
                ? 'bg-[var(--accent-brand)] hover:bg-[var(--accent-brand-hover)] text-[var(--accent-brand-contrast)] font-medium'
                : 'bg-[var(--status-danger-text)] hover:bg-[var(--status-danger-text)] text-[var(--text-inverse)] font-medium'
            }
          >
            {resolveConfirmButtonLabel(targetStatus, pending, state.ok)}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
