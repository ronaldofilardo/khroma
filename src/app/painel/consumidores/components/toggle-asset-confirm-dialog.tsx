'use client';

import { Button } from '@/design-system/primitives/button';
import { Modal } from '@/design-system/primitives/modal';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import type { FormState } from '@/lib/form-state';
import type { AssetDto } from '@/app/painel/consumidores/dto';
import { AssetSummaryCard, ConsequenceNotice } from './asset-summary-card';

/** Modal de confirmação com envio do formulário de status do ativo. */
export function ToggleAssetConfirmDialog({
  asset,
  enabling,
  state,
  pending,
  formAction,
  onClose,
}: {
  readonly asset: AssetDto;
  readonly enabling: boolean;
  readonly state: FormState;
  readonly pending: boolean;
  readonly formAction: (formData: FormData) => void;
  readonly onClose: () => void;
}) {
  return (
    <Modal
      isOpen
      onClose={() => !pending && onClose()}
      title={
        enabling ? 'Solicitar Boleto da 1ª Licença' : '⚠️ Confirmar Cancelamento Imediato de Serviço'
      }
      description={
        enabling
          ? `Confirmação da solicitação para "${asset.description}".`
          : `Atenção: o cancelamento do serviço tem efeito imediato.`
      }
      size="md"
    >
      <form action={formAction} className="flex flex-col gap-4">
        <input type="hidden" name="itemId" value={asset.id} />
        <input type="hidden" name="status" value={enabling ? 'LIGADO' : 'DESLIGADO'} />

        <AssetSummaryCard asset={asset} />
        <ConsequenceNotice asset={asset} enabling={enabling} />

        <FormFeedback ok={state.ok} message={state.message} />

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--border-default)]">
          <Button type="button" variant="outline" onClick={onClose} disabled={pending}>
            Voltar / Manter como está
          </Button>
          <Button
            type="submit"
            disabled={pending}
            className={
              enabling
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white font-medium'
                : 'bg-rose-600 hover:bg-rose-700 text-white font-medium'
            }
          >
            {pending
              ? 'Processando…'
              : enabling
                ? 'Confirmar Solicitação'
                : 'Confirmar Cancelamento Imediato'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
