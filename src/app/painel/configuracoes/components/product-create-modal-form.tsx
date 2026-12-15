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
import { ProductTermPricesFields } from './ProductTermPricesFields';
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

      <ProductTermPricesFields
        values={values}
        price24Value={formState.priceAmount24}
        onPrice24Change={formState.setPriceAmount24}
      />

      <ProductCreateDistributionFields
        values={formState.distribution}
        onValueChange={formState.setActorValue}
      />

      <ProductAssociatedServices
        isHardware={formState.isHardware}
        availableServices={availableServices}
      />

      <FormFeedback ok={state.ok} message={state.message} />

      <Button type="submit" size="sm" disabled={pending} className="self-start mt-2">
        {pending ? 'Salvando…' : 'Cadastrar Produto Completo'}
      </Button>
    </form>
  );
}
