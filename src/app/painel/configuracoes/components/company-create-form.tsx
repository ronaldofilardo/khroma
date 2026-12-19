'use client';

import { useState, useEffect, useActionState, useRef } from 'react';
import { Label } from '@/design-system/typography/label';
import { Button } from '@/design-system/primitives/button';
import { FieldError, FormFeedback } from '@/design-system/primitives/form-feedback';
import { INPUT_CLASS } from '@/design-system/tokens/input';
import { initialFormState } from '@/lib/form-state';
import { createCompanyAction } from '@/app/painel/configuracoes/actions/company-create-actions';
import { CnpjField } from '@/app/painel/components/cnpj-field';
import { ExistingProductLinkFields } from './existing-product-link-fields';
import { InlineProductCreateFields } from './inline-product-create-fields';
import { CompanyProductModeSelector, type ProductMode } from './company-product-mode-selector';
import type { LinkDto, ProductDto } from '@/app/painel/configuracoes/dto';

export function CompanyCreateForm({
  products,
  links,
  onSuccess,
}: {
  readonly products: readonly ProductDto[];
  readonly links: readonly LinkDto[];
  readonly onSuccess?: () => void;
}) {
  const [state, formAction, pending] = useActionState(createCompanyAction, initialFormState);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const [productMode, setProductMode] = useState<ProductMode>('none');
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const values = state.values;

  useEffect(() => {
    if (state.ok) onSuccess?.();
  }, [state.ok, onSuccess]);

  return (
    <form action={formAction} className="flex flex-col gap-4 text-xs">
      <div className="flex flex-col gap-3">
        <div>
          <Label htmlFor="comp-name">Razão Social</Label>
          <input
            ref={nameInputRef}
            id="comp-name"
            name="name"
            required
            placeholder="Ex: KHROMA Fornecedor Segurança Ltda."
            defaultValue={values?.['name']}
            className={INPUT_CLASS}
          />
          <FieldError message={state.fieldErrors?.['name']?.[0]} />
        </div>
        <CnpjField
          id="comp-document"
          name="document"
          defaultValue={values?.['document']}
          error={state.fieldErrors?.['document']?.[0]}
          onLookupSuccess={(data) => {
            if (nameInputRef.current && !nameInputRef.current.value.trim()) {
              nameInputRef.current.value = data.legalName || data.tradeName;
            }
          }}
        />
      </div>

      <CompanyProductModeSelector
        value={productMode}
        onChange={setProductMode}
        onChooseNone={() => {
          setProductMode('none');
          setSelectedProductId('');
        }}
      />

      {productMode === 'existing' && (
        <ExistingProductLinkFields products={products} links={links} selectedProductId={selectedProductId} onProductChange={setSelectedProductId} fieldErrors={state.fieldErrors} />
      )}
      {productMode === 'new' && <InlineProductCreateFields values={values} fieldErrors={state.fieldErrors} />}

      <FormFeedback ok={state.ok} message={state.message} />
      <div className="flex items-center justify-end gap-3 border-t border-[var(--border-subtle)] pt-3">
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? 'Processando…' : productMode === 'new' ? 'Cadastrar Fornecedor & Criar Produto' : productMode === 'existing' ? 'Cadastrar Empresa & Vincular' : 'Cadastrar Empresa'}
        </Button>
      </div>
    </form>
  );
}
