'use client';

import type { ProductDto } from '@/app/painel/configuracoes/dto';
import { INPUT_CLASS } from '@/design-system/tokens/input';
import { Label } from '@/design-system/typography/label';

export type ProductLifecycleMode = 'toggle-active' | 'delete';

interface ProductConfirmStepBodyProps {
  readonly product: ProductDto;
  readonly mode: ProductLifecycleMode;
  readonly step: 1 | 2;
  readonly confirmCode: string;
  readonly acknowledged: boolean;
  readonly disabled: boolean;
  readonly codeError?: string;
  readonly onConfirmCodeChange: (value: string) => void;
  readonly onAcknowledgedChange: (checked: boolean) => void;
}

/** Corpo das 2 etapas de confirmação para Inativar/Ativar ou Deletar produto. */
export function ProductConfirmStepBody({
  product,
  mode,
  step,
  confirmCode,
  acknowledged,
  disabled,
  codeError,
  onConfirmCodeChange,
  onAcknowledgedChange,
}: ProductConfirmStepBodyProps) {
  const isDelete = mode === 'delete';
  const targetActive = !product.active;
  const actionSummary = isDelete
    ? 'Excluir definitivamente este produto do catálogo (soft delete).'
    : targetActive
      ? 'Reativar este produto para novos vínculos e faturamento.'
      : 'Inativar este produto para novos vínculos no catálogo.';

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-3 text-xs">
        <p className="font-semibold text-[var(--color-text-primary)]">
          <span className="font-mono">{product.code}</span> — {product.name}
        </p>
        <p className="mt-1 text-[var(--color-text-secondary)]">
          Tipo: {product.isHardware ? 'Hardware' : 'Serviço'} · Situação atual:{' '}
          <strong>{product.active ? 'Ativo' : 'Inativo'}</strong>
        </p>
      </div>

      {step === 1 ? (
        <div
          className={`rounded-lg border p-3 text-xs ${
            isDelete
              ? 'border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]'
              : 'border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] text-[var(--status-pending-text)]'
          }`}
        >
          <p className="font-semibold">1ª Confirmação — Verifique o impacto</p>
          <p className="mt-1">{actionSummary}</p>
          {isDelete && (
            <p className="mt-1.5">
              Produtos com clientes ativos, estoque em posse, lotes abertos ou pedidos pendentes não podem ser deletados (use Inativar nesses casos).
            </p>
          )}
        </div>
      ) : (
        <div className="rounded-lg border border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] p-3 text-xs text-[var(--status-danger-text)]">
          <p className="font-semibold">2ª Confirmação — Confirmação final obrigatória</p>
          {isDelete ? (
            <div className="mt-2 flex flex-col gap-1.5">
              <Label htmlFor="confirm-archive-code">Digite o código <span className="font-mono font-bold">{product.code}</span> para confirmar:</Label>
              <input
                id="confirm-archive-code"
                type="text"
                value={confirmCode}
                onChange={(event) => onConfirmCodeChange(event.target.value)}
                disabled={disabled}
                placeholder={product.code}
                className={INPUT_CLASS}
                autoFocus
              />
              {codeError && <p className="text-[var(--status-danger-text)]">{codeError}</p>}
            </div>
          ) : (
            <label className="mt-2 flex cursor-pointer items-start gap-2">
              <input
                type="checkbox"
                checked={acknowledged}
                onChange={(event) => onAcknowledgedChange(event.target.checked)}
                disabled={disabled}
                className="mt-0.5 accent-[var(--color-primary)]"
              />
              <span>
                Confirmo que desejo {targetActive ? 'ativar' : 'inativar'} o produto{' '}
                <strong>{product.code}</strong>.
              </span>
            </label>
          )}
        </div>
      )}
    </div>
  );
}
