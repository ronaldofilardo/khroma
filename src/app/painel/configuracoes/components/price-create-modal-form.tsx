'use client';

import { useEffect, useActionState } from 'react';
import { Label } from '@/design-system/typography/label';
import { Button } from '@/design-system/primitives/button';
import { FieldError, FormFeedback } from '@/design-system/primitives/form-feedback';
import { createLicensePriceAction } from '@/app/painel/configuracoes/actions/price-actions';
import { initialFormState } from '@/lib/form-state';
import { getTodayIsoDate } from '@/lib/format';
import type { ProductDto } from '@/app/painel/configuracoes/dto';
import { INPUT_CLASS } from '@/design-system/tokens/input';

function PriceProductSelect({
  products, defaultValue, error,
}: {
  readonly products: readonly ProductDto[]; readonly defaultValue?: string; readonly error?: string;
}) {
  return (
    <div>
      <Label htmlFor="price-product">Produto</Label>
      <select id="price-product" name="productId" required key={`productId:${defaultValue ?? ''}`} defaultValue={defaultValue} className={INPUT_CLASS}>
        <option value="">Selecione…</option>
        {products.map((product) => (
          <option key={product.id} value={product.id}>{product.code} — {product.name}</option>
        ))}
      </select>
      <FieldError message={error} />
    </div>
  );
}

function PriceTermSelect({ defaultValue, error }: { readonly defaultValue?: string; readonly error?: string }) {
  return (
    <div>
      <Label htmlFor="price-termMonths">Prazo (meses)</Label>
      <select id="price-termMonths" name="termMonths" defaultValue={defaultValue ?? '24'} className={INPUT_CLASS}>
        <option value="24">24 meses</option>
        <option value="36">36 meses</option>
        <option value="48">48 meses</option>
      </select>
      <FieldError message={error} />
    </div>
  );
}

export function PriceCreateModalForm({
  products,
  onSuccess,
}: {
  readonly products: readonly ProductDto[];
  readonly onSuccess?: () => void;
}) {
  const [state, formAction, pending] = useActionState(createLicensePriceAction, initialFormState);
  const values = state.values;

  useEffect(() => {
    if (state.ok) {
      onSuccess?.();
    }
  }, [state.ok, onSuccess]);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <PriceProductSelect products={products} defaultValue={values?.['productId']} error={state.fieldErrors?.['productId']?.[0]} />

        <PriceTermSelect defaultValue={values?.['termMonths']} error={state.fieldErrors?.['termMonths']?.[0]} />

        <div>
          <Label htmlFor="price-amount">Valor mensal (R$)</Label>
          <input
            id="price-amount"
            name="amount"
            required
            inputMode="decimal"
            placeholder="Ex: 89,90"
            defaultValue={values?.['amount']}
            className={INPUT_CLASS}
          />
          <FieldError message={state.fieldErrors?.['amount']?.[0]} />
        </div>

        <div>
          <Label htmlFor="price-validFrom">Vigência a partir de</Label>
          <input
            id="price-validFrom"
            name="validFrom"
            type="date"
            required
            defaultValue={values?.['validFrom'] ?? getTodayIsoDate()}
            className={INPUT_CLASS}
          />
          <FieldError message={state.fieldErrors?.['validFrom']?.[0]} />
        </div>
      </div>

      <FormFeedback ok={state.ok} message={state.message} />

      <Button type="submit" size="sm" disabled={pending} aria-busy={pending} className="self-start">
        {pending ? 'Salvando…' : 'Cadastrar Preço'}
      </Button>
    </form>
  );
}
