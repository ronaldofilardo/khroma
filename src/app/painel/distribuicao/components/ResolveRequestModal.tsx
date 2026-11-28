'use client';

export type ResolveModalTarget = {
  readonly id: string;
  readonly status: 'ATENDIDO' | 'RECUSADO';
  readonly requesterName: string;
  readonly productName: string;
  readonly quantity: number;
};

type ModalProps = {
  readonly target: ResolveModalTarget | null;
  readonly onClose: () => void;
  readonly formAction: (payload: FormData) => void;
  readonly isPending: boolean;
};

export function ResolveRequestModal({ target, onClose, formAction, isPending }: ModalProps) {
  if (!target) return null;

  const isAttend = target.status === 'ATENDIDO';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6 shadow-xl">
        <div className="mb-4">
          <h2 className="text-base font-bold text-[var(--color-text-primary)]">
            {isAttend ? 'Atender Solicitação de Remessa' : 'Recusar Solicitação de Remessa'}
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)]">
            {isAttend
              ? 'Confirme o atendimento do pedido. O integrador será notificado no painel dele.'
              : 'Informe a justificativa da recusa para o integrador solicitante.'}
          </p>
        </div>

        <div className="mb-4 rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-3 text-xs">
          <p className="font-semibold text-[var(--color-text-primary)]">{target.requesterName}</p>
          <p className="text-[var(--color-text-secondary)]">
            {target.quantity}x {target.productName}
          </p>
        </div>

        <form action={formAction} className="flex flex-col gap-4">
          <input type="hidden" name="requestId" value={target.id} />
          <input type="hidden" name="status" value={target.status} />

          <div>
            <label htmlFor="responseNotes" className="block text-xs font-semibold text-[var(--color-text-primary)] mb-1">
              {isAttend ? 'Notas de Envio / Despacho (Opcional):' : 'Motivo da Recusa (Opcional):'}
            </label>
            <textarea
              id="responseNotes"
              name="responseNotes"
              rows={3}
              placeholder={
                isAttend
                  ? 'Ex: Despachado lote com totens via transportadora...'
                  : 'Ex: Sem previsão de estoque para este modelo no momento...'
              }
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
              className={`rounded px-4 py-1.5 text-xs font-semibold text-white transition-colors ${
                isAttend ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-red-600 hover:bg-red-700'
              }`}
            >
              {isPending ? 'Salvando...' : isAttend ? 'Confirmar Atendimento' : 'Confirmar Recusa'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
