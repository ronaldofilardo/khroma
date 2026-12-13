'use client';

import { useActionState, useEffect, useState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { Modal } from '@/design-system/primitives/modal';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { initialFormState } from '@/lib/form-state';
import type { AssetDto } from '@/app/painel/consumidores/dto';
import { formatMoney } from '@/app/painel/consumidores/utils/formatters';
import { enableAllAccountAssetsAction } from '@/app/painel/consumidores/contract-item-bulk-actions';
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
  const [state, formAction, pending] = useActionState(enableAllAccountAssetsAction, initialFormState);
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
          ? 'Ativar Todas as Licenças (Etapa 1 de 2)'
          : 'Confirmar Ativação em Lote (Etapa 2 de 2)'
      }
      description={
        step === 1
          ? `Revise os equipamentos (S/N) e serviços de "${accountName}" antes de prosseguir.`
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
              Você está prestes a ligar <strong>{eligible.length} licença(s)</strong> de{' '}
              <strong>{accountName}</strong>, adicionando{' '}
              <strong>{formatMoney(totalMonthly)}/mês</strong> ao faturamento. O 1º boleto é gerado
              depois, no card da conta, e o uso libera após confirmação do pagamento.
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
              {pending ? 'Ativando…' : state.ok ? 'Concluído' : 'Confirmar Ativação de Todas'}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
