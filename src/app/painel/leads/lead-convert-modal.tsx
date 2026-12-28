'use client';

import { useActionState, useEffect } from 'react';
import { initialFormState } from '@/lib/form-state';
import { createConsumerAccountAction } from '@/app/painel/consumidores/consumer-account-actions';
import { Modal } from '@/design-system/primitives/modal';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import type { LeadItem } from './lead-types';
import { LeadConvertFields } from './lead-convert-fields';

export function LeadConvertModal({
  lead,
  isOpen,
  onClose,
}: {
  readonly lead: LeadItem;
  readonly isOpen: boolean;
  readonly onClose: () => void;
}) {
  const [state, formAction, pending] = useActionState(
    createConsumerAccountAction,
    initialFormState,
  );

  const submitDisabled = pending || state.ok;

  useEffect(() => {
    if (state.ok) {
      const timer = setTimeout(() => {
        onClose();
      }, 1200);
      return () => clearTimeout(timer);
    }
  }, [state.ok, onClose]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => !pending && onClose()}
      title="Converter Lead em Cliente"
      description="Confirme a conversão do lead em cliente e informe o CPF ou CNPJ para faturamento."
      size="xl"
    >
      <form action={formAction} className="flex flex-col gap-4">
        <input type="hidden" name="leadId" value={lead.id} />

        <div className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-inset)] p-3 text-xs text-[var(--text-secondary)] flex flex-wrap gap-x-4 gap-y-1">
          <div><strong className="text-[var(--text-primary)]">Origem:</strong> {lead.origin}</div>
          <div><strong className="text-[var(--text-primary)]">E-mail:</strong> {lead.email}</div>
          <div><strong className="text-[var(--text-primary)]">Telefone:</strong> {lead.phone}</div>
          {lead.ddd && <div><strong className="text-[var(--text-primary)]">DDD:</strong> ({lead.ddd})</div>}
        </div>

        <LeadConvertFields lead={lead} state={state} />
        <FormFeedback ok={state.ok} message={state.message} />

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-[var(--border-default)]">
          <Button type="button" variant="outline" onClick={onClose} disabled={pending}>
            Cancelar
          </Button>
          <Button
            type="submit"
            disabled={submitDisabled}
            aria-busy={pending}
          >
            {pending ? 'Convertendo…' : state.ok ? 'Convertido' : 'Confirmar Conversão & Criar Cliente'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
