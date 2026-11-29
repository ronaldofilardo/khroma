'use client';

import { useActionState, useEffect, useState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { Modal } from '@/design-system/primitives/modal';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { createConsumerAccountAction } from '@/app/painel/consumidores/consumer-account-actions';
import { initialFormState } from '@/lib/form-state';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import { ConsumerDueDayField } from './consumer-due-day-field';
import { ConsumerIdentityFields } from './consumer-create-fields';
import { ConsumerContactFields } from './consumer-contact-fields';
import { ConsumerResponsibleFields } from './consumer-responsible-fields';
import { InitialAssetFields } from './consumer-initial-asset-fields';

export function ConsumerCreateModal(props: {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly products: readonly ProductOptionDto[];
}) {
  if (!props.isOpen) return null;
  return <ConsumerCreateModalContent {...props} />;
}

function ConsumerCreateModalContent({
  isOpen,
  onClose,
  products,
}: {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly products: readonly ProductOptionDto[];
}) {
  const [state, formAction, pending] = useActionState(
    createConsumerAccountAction,
    initialFormState,
  );
  const [documentValue, setDocumentValue] = useState(state.values?.['document'] ?? '');
  const isPj = documentValue.replace(/\D/g, '').length > 11;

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
      onClose={onClose}
      title="Novo Consumidor Final"
      description="Cadastre um novo cliente e vincule opcionalmente os equipamentos/serviços contratados."
      size="2xl"
    >
      <form action={formAction} className="flex flex-col gap-4">
        <ConsumerIdentityFields
          state={state}
          documentValue={documentValue}
          onDocumentChange={setDocumentValue}
        />
        <ConsumerContactFields state={state} />
        <ConsumerResponsibleFields state={state} visible={isPj} />
        <ConsumerDueDayField state={state} />
        <InitialAssetFields products={products} />

        <FormFeedback ok={state.ok} message={state.message} />

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-[var(--border-default)]">
          <Button type="button" variant="outline" onClick={onClose} disabled={pending}>
            Cancelar
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? 'Salvando…' : 'Cadastrar Consumidor'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
