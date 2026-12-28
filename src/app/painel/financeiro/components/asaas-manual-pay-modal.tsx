'use client';

import { useActionState, useState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { initialFormState } from '@/lib/form-state';
import { markIntegratorAsaasManualPaidAction } from '@/app/painel/financeiro/integrator-asaas-charge-actions';

export function AsaasManualPayModal({ chargeId }: { readonly chargeId: string }) {
  const [open, setOpen] = useState(false);
  const [forceOverride, setForceOverride] = useState(false);
  const [state, action, pending] = useActionState(markIntegratorAsaasManualPaidAction, initialFormState);

  if (!open) {
    return (
      <Button type="button" size="sm" onClick={() => setOpen(true)}>
        Baixa manual
      </Button>
    );
  }

  return (
    <form
      action={action}
      className="flex flex-wrap items-end justify-end gap-2 rounded-[var(--radius-sm)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] p-2 text-xs"
    >
      <input type="hidden" name="chargeId" value={chargeId} />
      <select
        name="method"
        defaultValue="PIX_DIRETO"
        className="rounded-[var(--radius-sm)] border border-[var(--color-border-strong)] px-2 py-1 text-xs"
      >
        <option value="DINHEIRO">Dinheiro</option>
        <option value="PIX_DIRETO">Pix direto</option>
        <option value="TRANSFERENCIA">Transferência</option>
        <option value="OUTRO">Outro</option>
      </select>
      <input
        name="reason"
        required
        minLength={forceOverride ? 10 : 3}
        placeholder={forceOverride ? 'Justificativa override (mín. 10 carac.)' : 'Motivo (ex.: pago em mãos)'}
        className="rounded-[var(--radius-sm)] border border-[var(--color-border-strong)] px-2 py-1 text-xs"
      />
      <label className="flex items-center gap-1 text-[11px] text-[var(--color-text-secondary)]">
        <input
          type="checkbox"
          name="forceManualOverride"
          value="true"
          checked={forceOverride}
          onChange={(evt) => setForceOverride(evt.target.checked)}
        />
        Forçar se Asaas indisponível
      </label>
      <Button type="submit" size="sm" disabled={pending} aria-busy={pending}>{pending ? 'Salvando…' : 'Confirmar'}</Button>
      <Button type="button" size="sm" variant="outline" onClick={() => setOpen(false)}>Fechar</Button>
      <FormFeedback ok={state.ok} message={state.message} />
    </form>
  );
}
