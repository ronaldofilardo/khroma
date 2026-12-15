'use client';

import { useActionState, useEffect, useState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { Modal } from '@/design-system/primitives/modal';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { initialFormState } from '@/lib/form-state';
import type { AssetDto } from '@/app/painel/consumidores/dto';
import { formatMoney } from '@/app/painel/consumidores/utils/formatters';
import { requestServiceFirstBoletoAction } from '@/app/painel/consumidores/activation-boleto-actions';
import { BulkEnableAssetsList } from './bulk-enable-assets-list';

type Props = {
  readonly accountId: string;
  readonly accountName: string;
  readonly eligible: readonly AssetDto[];
  readonly skippedCount: number;
  readonly onClose: () => void;
};

/** Modal em 2 etapas para dupla confirmação da ativação de todas as licenças elegíveis. */
export function BulkEnableAssetsModal({
  accountId,
  accountName,
  eligible,
  skippedCount,
  onClose,
}: Props) {
  const [step, setStep] = useState<1 | 2>(1);
  const [state, formAction, pending] = useActionState(requestServiceFirstBoletoAction, initialFormState);
  const submitDisabled = pending || state.ok;
  const totalMonthly = eligible.reduce((sum, asset) => sum + (asset.currentPrice ?? 0), 0);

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
        step === 1
          ? 'Solicitar Boleto — Todas as 1ªs Licenças (Etapa 1 de 2)'
          : 'Confirmar Solicitação de Boleto em Lote (Etapa 2 de 2)'
      }
      description={
        step === 1
          ? `Revise os serviços de "${accountName}" antes de solicitar o boleto das 1ªs licenças.`
          : `Confirmação final para "${accountName}".`
      }
      size="lg"
    >
      {step === 1 ? (
        <div className="flex flex-col gap-4">
          <BulkEnableAssetsList eligible={eligible} skippedCount={skippedCount} />
          <div className="flex items-center justify-end gap-3 border-t border-[var(--border-default)] pt-3">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={() => setStep(2)}
              className="bg-[var(--accent-brand)] hover:bg-[var(--accent-brand-hover)] text-[var(--accent-brand-contrast)] font-medium"
            >
              Continuar para Confirmação Final →
            </Button>
          </div>
        </div>
      ) : (
        <form action={formAction} className="flex flex-col gap-4">
          <input type="hidden" name="consumerAccountId" value={accountId} />
          <div className="rounded-md border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] p-3 text-sm text-[var(--status-pending-text)]">
            <p className="font-semibold">Dupla confirmação necessária</p>
            <p className="mt-1 text-xs text-[var(--status-pending-text)]">
              Você está solicitando o boleto da 1ª licença cheia para <strong>{eligible.length} serviço(s)</strong> de{' '}
              <strong>{accountName}</strong> ({formatMoney(totalMonthly)}/mês). O SUPORTE enviará o boleto;
              a ativação ocorre somente após você informar o pagamento e o SUPORTE confirmar.
            </p>
          </div>

          <FormFeedback ok={state.ok} message={state.message} />

          <div className="flex items-center justify-end gap-3 border-t border-[var(--border-default)] pt-3">
            <Button type="button" variant="outline" onClick={() => setStep(1)} disabled={submitDisabled}>
              ← Voltar à revisão
            </Button>
            <Button
              type="submit"
              disabled={submitDisabled}
              className="bg-[var(--accent-brand)] hover:bg-[var(--accent-brand-hover)] text-[var(--accent-brand-contrast)] font-medium"
            >
              {pending ? 'Solicitando…' : state.ok ? 'Concluído' : 'Solicitar Boleto de Todas'}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
