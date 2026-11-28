'use client';

import { useEffect, useActionState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { createProductLinkAction } from '@/app/painel/configuracoes/actions/link-actions';
import { initialFormState } from '@/lib/form-state';
import type { CompanyDto, ProductDto } from '@/app/painel/configuracoes/dto';
import { LinkFormFields } from './link-form-fields';

export function LinkCreateForm({
  products,
  companies,
  defaultProductId,
  onSuccess,
}: {
  readonly products: readonly ProductDto[];
  readonly companies: readonly CompanyDto[];
  readonly defaultProductId?: string;
  readonly onSuccess?: () => void;
}) {
  const [state, formAction, pending] = useActionState(createProductLinkAction, initialFormState);
  const values = state.values;
  const initialProductId = values?.['productId'] ?? defaultProductId ?? '';

  useEffect(() => {
    if (state.ok) {
      onSuccess?.();
    }
  }, [state.ok, onSuccess]);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <LinkFormFields
        products={products}
        companies={companies}
        initialProductId={initialProductId}
        values={values}
        fieldErrors={state.fieldErrors}
      />
      <FormFeedback ok={state.ok} message={state.message} />
      <Button type="submit" size="sm" disabled={pending} className="self-start">
        {pending ? 'Vinculando…' : 'Criar Vínculo'}
      </Button>
    </form>
  );
}
