'use client';

import { useEffect, useActionState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { createFullProductAction } from '@/app/painel/configuracoes/actions/product-create-actions';
import { initialFormState } from '@/lib/form-state';
import type { CompanyDto, ProductDto } from '@/app/painel/configuracoes/dto';
import { CreateProductIdentityFields } from './product-create-identity-fields';
import { ProductCreateComodatoFields } from './product-create-comodato-fields';
import { ProductCreateDistributionFields } from './product-create-distribution-fields';
import { ProductAssociatedServices } from './product-associated-services';
import { useProductCreateState } from './use-product-create-state';

export function ProductCreateModalForm({
  companies = [],
  availableServices = [],
  onSuccess,
}: {
  readonly companies?: readonly CompanyDto[];
  readonly availableServices?: readonly ProductDto[];
  readonly onSuccess?: () => void;
}) {
  const [state, formAction, pending] = useActionState(createFullProductAction, initialFormState);
  const values = state.values;
  const formState = useProductCreateState(values);

  useEffect(() => {
    if (state.ok) onSuccess?.();
  }, [state.ok, onSuccess]);

  return (
    <form action={formAction} className="flex flex-col gap-4 text-xs">
      <CreateProductIdentityFields
        values={values}
        fieldErrors={state.fieldErrors}
        isHardware={formState.isHardware}
        onHardwareChange={formState.handleHardwareChange}
        companies={companies}
      />

      <ProductCreateComodatoFields
        isHardware={formState.isHardware}
        hasComodato={formState.hasComodato}
        onComodatoChange={formState.setHasComodato}
        allowedMonths={formState.allowedMonths}
        onToggleMonth={formState.handleToggleMonth}
      />

      <div className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-3 text-xs text-[var(--color-text-secondary)]">
        <span className="block font-semibold text-[var(--color-text-primary)] mb-0.5">
          Valores de Comodato (24 / 36 / 48 meses)
        </span>
        Após cadastrar o produto, defina os valores mensais por prazo no botão &quot;Alterar Comodato&quot; da aba Produtos &amp; Serviços.
      </div>

      <ProductCreateDistributionFields
        values={formState.distribution}
        onValueChange={formState.setActorValue}
      />

      <ProductAssociatedServices
        isHardware={formState.isHardware}
        availableServices={availableServices}
      />

      <FormFeedback ok={state.ok} message={state.message} />

      <Button type="submit" size="sm" disabled={pending} aria-busy={pending} className="self-start mt-2">
        {pending ? 'Salvando…' : 'Cadastrar Produto Completo'}
      </Button>
    </form>
  );
}
