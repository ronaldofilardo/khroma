'use client';

import { Modal } from '@/design-system/primitives/modal';
import { Label } from '@/design-system/typography/label';

export type ResolveModalTarget = {
  readonly id: string;
  readonly status: 'RECUSADO';
  readonly requesterName: string;
  readonly productName: string;
  readonly quantity: number;
};

type ModalProps = {
  readonly target: ResolveModalTarget | null;
  readonly onClose: () => void;
  readonly formAction: (payload: FormData) => void;
  readonly isPending: boolean;
  readonly errorMessage?: string | null;
};

export function ResolveRequestModal({ target, onClose, formAction, isPending, errorMessage }: ModalProps) {
  if (!target) return null;

  return (
    <Modal
      isOpen={Boolean(target)}
      onClose={onClose}
      confirmOnDismiss={false}
      size="md"
      title="Recusar Solicitação de Remessa"
      description="Informe a justificativa da recusa para o solicitante."
    >
      <div className="mb-4 rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-3 text-xs">
        <p className="font-semibold text-[var(--color-text-primary)]">{target.requesterName}</p>
        <p className="text-[var(--color-text-secondary)]">
          {target.quantity}x {target.productName}
        </p>
      </div>

      {errorMessage && (
        <div className="mb-4 rounded bg-[var(--status-danger-surface)] p-2.5 text-xs font-semibold text-[var(--status-danger-text)]">
          {errorMessage}
        </div>
      )}

      <form action={formAction} className="flex flex-col gap-4">
        <input type="hidden" name="requestId" value={target.id} />
        <input type="hidden" name="status" value="RECUSADO" />

        <div>
          <Label htmlFor="responseNotes" size="xs" weight="semibold" className="mb-1">
            Motivo da Recusa (Opcional):
          </Label>
          <textarea
            id="responseNotes"
            name="responseNotes"
            rows={3}
            placeholder="Ex: Sem previsão de estoque para este modelo no momento..."
            className="w-full rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-2.5 text-xs text-[var(--color-text-primary)]"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-[var(--color-border-subtle)]">
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="rounded border border-[var(--color-border-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-subtle)]"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isPending}
            aria-busy={isPending}
            className="rounded bg-[var(--status-danger-text)] px-4 py-1.5 text-xs font-semibold text-[var(--text-inverse)] transition-colors hover:opacity-90"
          >
            {isPending ? 'Salvando…' : 'Confirmar Recusa'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
