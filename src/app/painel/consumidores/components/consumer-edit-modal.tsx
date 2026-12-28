'use client';

import { useActionState, useEffect, useState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { Modal } from '@/design-system/primitives/modal';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { updateConsumerAccountAction } from '@/app/painel/consumidores/consumer-account-actions';
import type { ConsumerAccountEditDto } from '@/app/painel/consumidores/consumer-edit-dto';
import { initialFormState, type FormState } from '@/lib/form-state';
import { ConsumerIdentityFields } from './consumer-create-fields';
import { ConsumerContactFields } from './consumer-contact-fields';
import { ConsumerResponsibleFields } from './consumer-responsible-fields';

function toInitialValues(account: ConsumerAccountEditDto): Record<string, string> {
  return {
    name: account.name,
    kind: account.kind,
    document: account.document,
    cep: account.cep,
    addressNumber: account.addressNumber,
    phone: account.phone,
    email: account.email,
    responsibleName: account.responsibleName,
    responsibleCpf: account.responsibleCpf,
    responsibleEmail: account.responsibleEmail,
    responsiblePhone: account.responsiblePhone,
    responsibleRole: account.responsibleRole,
  };
}

export function ConsumerEditModal(props: {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly account: ConsumerAccountEditDto;
}) {
  if (!props.isOpen) return null;
  return <ConsumerEditModalContent {...props} />;
}

function ConsumerEditModalContent({
  isOpen,
  onClose,
  account,
}: {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly account: ConsumerAccountEditDto;
}) {
  const initialValues = toInitialValues(account);
  const [state, formAction, pending] = useActionState(
    updateConsumerAccountAction,
    { ...initialFormState, values: initialValues },
  );
  const [documentValue, setDocumentValue] = useState(state.values?.['document'] ?? account.document);
  const isPj = documentValue.replace(/\D/g, '').length > 11;
  const effectiveState: FormState = state.values ? state : { ...state, values: initialValues };
  const submitDisabled = pending || state.ok;

  useEffect(() => {
    if (!state.ok) return;
    const timer = setTimeout(() => onClose(), 1200);
    return () => clearTimeout(timer);
  }, [state.ok, onClose]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => !pending && onClose()}
      title="Editar dados do cliente"
      description="Atualize cadastro, CPF/CNPJ, endereço e contato. Vencimento e prazo permanecem no painel comercial."
      size="2xl"
    >
      <form action={formAction} className="flex flex-col gap-4">
        <input type="hidden" name="accountId" value={account.id} />
        <ConsumerIdentityFields state={effectiveState} documentValue={documentValue} onDocumentChange={setDocumentValue} />
        <ConsumerContactFields state={effectiveState} />
        <ConsumerResponsibleFields state={effectiveState} visible={isPj} />
        <FormFeedback ok={state.ok} message={state.message} />
        <div className="flex items-center justify-end gap-3 border-t border-[var(--border-default)] pt-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={pending}>Cancelar</Button>
          <Button type="submit" disabled={submitDisabled} aria-busy={pending}>{pending ? 'Salvando…' : state.ok ? 'Salvo' : 'Salvar alterações'}</Button>
        </div>
      </form>
    </Modal>
  );
}
