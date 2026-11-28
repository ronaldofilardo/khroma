'use client';

import { useEffect, useActionState } from 'react';
import { Label } from '@/design-system/typography/label';
import { Button } from '@/design-system/primitives/button';
import { FieldError, FormFeedback } from '@/design-system/primitives/form-feedback';
import { createParticipationAction } from '@/app/painel/configuracoes/actions/participation-actions';
import { initialFormState } from '@/lib/form-state';
import type { ProductDto } from '@/app/painel/configuracoes/dto';
import { INPUT_CLASS } from '@/design-system/tokens/input';
import { ParticipationActorSelect, ParticipationAmountFields } from './participation-fields';

function ParticipationFieldsGrid({
  products,
  initialProductId,
  values,
  fieldErrors,
}: {
  readonly products: readonly ProductDto[];
  readonly initialProductId: string;
  readonly values?: Readonly<Record<string, string>>;
  readonly fieldErrors?: Readonly<Record<string, readonly string[]>>;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <Label htmlFor="part-product">Produto</Label>
        <select
          id="part-product"
          name="productId"
          required
          key={`productId:${initialProductId}`}
          defaultValue={initialProductId}
          className={INPUT_CLASS}
        >
          <option value="">Selecione…</option>
          {products.map((product) => (
            <option key={product.id} value={product.id}>
              {product.code} — {product.name}
            </option>
          ))}
        </select>
        <FieldError message={fieldErrors?.['productId']?.[0]} />
      </div>

      <ParticipationActorSelect values={values} fieldErrors={fieldErrors} />
      <ParticipationAmountFields values={values} fieldErrors={fieldErrors} />
    </div>
  );
}

export function ParticipationCreateModalForm({
  products,
  defaultProductId,
  onSuccess,
}: {
  readonly products: readonly ProductDto[];
  readonly defaultProductId?: string;
  readonly onSuccess?: () => void;
}) {
  const [state, formAction, pending] = useActionState(createParticipationAction, initialFormState);
  const values = state.values;
  const initialProductId = values?.['productId'] ?? defaultProductId ?? '';

  useEffect(() => {
    if (state.ok) {
      onSuccess?.();
    }
  }, [state.ok, onSuccess]);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <ParticipationFieldsGrid
        products={products}
        initialProductId={initialProductId}
        values={values}
        fieldErrors={state.fieldErrors}
      />

      <FormFeedback ok={state.ok} message={state.message} />

      <Button type="submit" size="sm" disabled={pending} className="self-start">
        {pending ? 'Salvando…' : 'Cadastrar Repasse Fixo'}
      </Button>
    </form>
  );
}
