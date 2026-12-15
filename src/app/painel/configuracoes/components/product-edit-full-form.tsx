'use client';

import { useEffect, useActionState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { updateFullProductAction } from '@/app/painel/configuracoes/actions/product-update-actions';
import { initialFormState } from '@/lib/form-state';
import type { CompanyDto, LinkDto, ParticipationDto, PriceDto, ProductDto } from '@/app/painel/configuracoes/dto';
import { ProductEditIdentityFields } from './product-edit-identity-fields';
import { ProductCreateComodatoFields } from './product-create-comodato-fields';
import { ProductCreateDistributionFields } from './product-create-distribution-fields';
import { ProductTermPricesFields } from './ProductTermPricesFields';
import { ProductAssociatedServices } from './product-associated-services';
import { useProductEditState } from './use-product-edit-state';

export function ProductEditFullForm({
  product,
  currentPrice,
  currentLink,
  participations,
  companies = [],
  availableServices = [],
  onClose,
}: {
  readonly product: ProductDto;
  readonly currentPrice?: PriceDto;
  readonly currentLink?: LinkDto;
  readonly participations: readonly ParticipationDto[];
  readonly companies: readonly CompanyDto[];
  readonly availableServices?: readonly ProductDto[];
  readonly onClose: () => void;
}) {
  const [state, formAction, pending] = useActionState(updateFullProductAction, initialFormState);
  const editState = useProductEditState(product, participations, currentPrice?.amount);

  useEffect(() => {
    if (state.ok) {
      const timer = setTimeout(() => onClose(), 900);
      return () => clearTimeout(timer);
    }
  }, [state.ok, onClose]);

  return (
    <form action={formAction} className="flex flex-col gap-4 text-xs">
      <input type="hidden" name="productId" value={product.id} />

      <ProductEditIdentityFields
        product={product}
        isHardware={editState.isHardware}
        onHardwareChange={editState.handleHardwareChange}
        companies={companies}
        currentCompanyId={currentLink?.companyId}
      />

      <ProductCreateComodatoFields
        isHardware={editState.isHardware}
        hasComodato={editState.hasComodato}
        onComodatoChange={editState.setHasComodato}
        allowedMonths={editState.allowedMonths}
        onToggleMonth={editState.handleToggleMonth}
        defaultEquipmentPrice={product.equipmentPrice}
      />

      <ProductTermPricesFields
        defaultPrices={product.pricesByTerm}
        price24Value={editState.priceAmount24}
        onPrice24Change={editState.setPriceAmount24}
      />

      <ProductCreateDistributionFields
        values={editState.distribution}
        onValueChange={editState.setActorValue}
      />

      <ProductAssociatedServices
        product={product}
        isHardware={editState.isHardware}
        availableServices={availableServices}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border-subtle)] pt-3">
        <FormFeedback ok={state.ok} message={state.message} />
        <div className="flex items-center gap-3 ml-auto">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" size="sm" disabled={pending}>
            {pending ? 'Salvando Alterações…' : 'Salvar Todas as Alterações'}
          </Button>
        </div>
      </div>
    </form>
  );
}
