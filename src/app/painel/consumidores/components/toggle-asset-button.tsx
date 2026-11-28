'use client';

import { useState, useActionState, useEffect } from 'react';
import { Button } from '@/design-system/primitives/button';
import { Modal } from '@/design-system/primitives/modal';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { setAssetStatusAction } from '@/app/painel/consumidores/actions';
import { initialFormState, type FormState } from '@/lib/form-state';
import type { AssetDto } from '@/app/painel/consumidores/dto';

function formatMoney(amount: number): string {
  return amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

/** Resumo do ativo exibido dentro do modal de confirmação. */
function AssetSummaryCard({ asset }: { readonly asset: AssetDto }) {
  return (
    <div className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-inset)] p-3 text-sm">
      <div className="font-semibold text-[var(--text-primary)]">{asset.description}</div>
      <div className="text-xs text-[var(--text-secondary)] mt-0.5">{asset.productLabel}</div>
      {asset.serialNumber && (
        <div className="text-xs font-mono text-indigo-300 mt-1">S/N: {asset.serialNumber}</div>
      )}
      <div className="mt-2 text-xs font-semibold text-emerald-400">
        Valor mensal:{' '}
        {asset.currentPrice !== null
          ? `${formatMoney(asset.currentPrice)}/mês`
          : 'sem preço cadastrado'}
      </div>
    </div>
  );
}

/** Texto de consequência: ativação imediata ou cancelamento imediato. */
function ConsequenceNotice({
  asset,
  enabling,
}: {
  readonly asset: AssetDto;
  readonly enabling: boolean;
}) {
  if (enabling) {
    return (
      <p className="text-sm text-[var(--text-secondary)]">
        Ao ativar, a licença será liberada para uso imediatamente e o valor de{' '}
        <strong className="text-[var(--text-primary)]">
          {asset.currentPrice !== null ? formatMoney(asset.currentPrice) : 'R$ 0,00'}/mês
        </strong>{' '}
        passará a ser faturado no ciclo mensal deste consumidor.
      </p>
    );
  }

  return (
    <div className="rounded-md border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">
      <p className="font-bold">Cancelamento Imediato do Serviço:</p>
      <p className="mt-1 text-xs text-rose-200">
        O item deixará de ser cobrado no faturamento e todos os acessos, recursos ou retransmissões
        associadas a esta licença serão <strong>interrompidos imediatamente</strong>.
      </p>
    </div>
  );
}

/** Modal de confirmação com envio do formulário de status do ativo. */
function ToggleAssetConfirmDialog({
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
        enabling ? 'Ativar Licença de Serviço' : '⚠️ Confirmar Cancelamento Imediato de Serviço'
      }
      description={
        enabling
          ? `Confirmação de ativação para "${asset.description}".`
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
                ? 'Confirmar Ativação'
                : 'Confirmar Cancelamento Imediato'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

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
