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
import { computeFirstBoletoPreview } from './bulk-enable-totals';

type Props = {
  readonly accountId: string;
  readonly accountName: string;
  readonly accountItems: readonly AssetDto[];
  readonly eligible: readonly AssetDto[];
  readonly skippedCount: number;
  readonly onClose: () => void;
};

/** Modal em 2 etapas para dupla confirmação do 1º boleto (1ªs licenças + 1ª parcela de comodato). */
export function BulkEnableAssetsModal({
  accountId, accountName, accountItems, eligible, skippedCount, onClose,
}: Props) {
  const [step, setStep] = useState<1 | 2>(1);
  const [state, formAction, pending] = useActionState(requestServiceFirstBoletoAction, initialFormState);
  const submitDisabled = pending || state.ok;
  const preview = computeFirstBoletoPreview(eligible, accountItems);
  const hasComodato = preview.comodatoHardwares.length > 0;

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
          ? `Solicitar 1º Boleto — ${hasComodato ? 'Licenças + Comodato' : '1ªs Licenças'} (1/2)`
          : 'Confirmar Solicitação do 1º Boleto (2/2)'
      }
      description={
        step === 1
          ? `Revise os serviços e equipamentos em comodato de "${accountName}" antes de enviar ao SUPORTE.`
          : `Confirmação final para "${accountName}".`
      }
      size="lg"
    >
      {step === 1 ? (
        <div className="flex flex-col gap-4">
          <BulkEnableAssetsList eligible={eligible} skippedCount={skippedCount} />
          {hasComodato && (
            <div className="rounded-md border border-[var(--status-info-border)] bg-[var(--status-info-surface)] p-3 text-xs">
              <div className="font-bold text-[var(--status-info-text)] mb-1">
                Equipamentos em Comodato incluídos (1ª parcela): {preview.comodatoHardwares.length} un.
              </div>
              <div className="flex flex-wrap gap-1.5">
                {preview.comodatoHardwares.map((hw) => (
                  <span key={hw.id} className="rounded bg-[var(--surface-card)] border border-[var(--border-subtle)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-primary)]">
                    {hw.description} ({hw.serialNumber}){hw.installmentAmount ? ` · ${formatMoney(hw.installmentAmount)}` : ''}
                  </span>
                ))}
              </div>
            </div>
          )}
          <div className="flex items-center justify-end gap-3 border-t border-[var(--border-default)] pt-3">
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="button" onClick={() => setStep(2)} className="bg-[var(--accent-brand)] hover:bg-[var(--accent-brand-hover)] text-[var(--accent-brand-contrast)] font-medium">
              Continuar para Confirmação Final →
            </Button>
          </div>
        </div>
      ) : (
        <form action={formAction} className="flex flex-col gap-4">
          <input type="hidden" name="consumerAccountId" value={accountId} />
          <div className="rounded-md border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] p-3 text-xs text-[var(--status-pending-text)] space-y-1">
            <p className="font-semibold text-sm">Dupla confirmação do 1º Boleto</p>
            <p>1ªs Licenças ({eligible.length} serviço(s)): <strong>{formatMoney(preview.servicesTotal)}</strong></p>
            {hasComodato && (
              <p>1ª Parcela Comodato ({preview.comodatoHardwares.length} equipamento(s)): <strong>{formatMoney(preview.comodatoTotal)}</strong></p>
            )}
            <p className="pt-1 font-bold">Total estimado do 1º boleto: {formatMoney(preview.estimatedTotal)}</p>
            <p className="text-[11px]">O SUPORTE liberará o boleto; a ativação ocorre após você informar o pagamento e o SUPORTE confirmar.</p>
          </div>
          <FormFeedback ok={state.ok} message={state.message} />
          <div className="flex items-center justify-end gap-3 border-t border-[var(--border-default)] pt-3">
            <Button type="button" variant="outline" onClick={() => setStep(1)} disabled={submitDisabled}>← Voltar</Button>
            <Button type="submit" disabled={submitDisabled} className="bg-[var(--accent-brand)] hover:bg-[var(--accent-brand-hover)] text-[var(--accent-brand-contrast)] font-medium">
              {pending ? 'Solicitando…' : state.ok ? 'Concluído' : 'Solicitar 1º Boleto'}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
