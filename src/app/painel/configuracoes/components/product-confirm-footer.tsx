'use client';

import { Button } from '@/design-system/primitives/button';

interface ProductConfirmFooterProps {
  readonly step: 1 | 2;
  readonly isDelete: boolean;
  readonly targetActive: boolean;
  readonly pending: boolean;
  readonly isSecondStepReady: boolean;
  readonly onContinue: () => void;
  readonly onCancel: () => void;
}

/** Rodapé com botões da 1ª e 2ª confirmação do modal de ciclo de vida do produto. */
export function ProductConfirmFooter({
  step,
  isDelete,
  targetActive,
  pending,
  isSecondStepReady,
  onContinue,
  onCancel,
}: ProductConfirmFooterProps) {
  const submitLabel = isDelete
    ? 'Excluir Definitivamente'
    : targetActive
      ? 'Confirmar Ativação'
      : 'Confirmar Inativação';

  return (
    <div className="flex items-center justify-end gap-3 border-t border-[var(--color-border-subtle)] pt-3">
      <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
        Cancelar
      </Button>
      {step === 1 ? (
        <Button type="button" onClick={onContinue} disabled={pending}>
          Continuar (Etapa 2/2)
        </Button>
      ) : (
        <Button
          type="submit"
          disabled={pending || !isSecondStepReady}
          aria-busy={pending}
          className={isDelete ? 'bg-[var(--status-danger-text)] hover:bg-[var(--status-danger-text)] text-[var(--text-inverse)]' : undefined}
        >
          {pending ? 'Processando…' : submitLabel}
        </Button>
      )}
    </div>
  );
}
