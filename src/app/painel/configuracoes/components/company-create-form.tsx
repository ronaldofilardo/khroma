'use client';

import { useState, useEffect, useActionState, useRef } from 'react';
import { Label } from '@/design-system/typography/label';
import { Button } from '@/design-system/primitives/button';
import { FieldError, FormFeedback } from '@/design-system/primitives/form-feedback';
import { INPUT_CLASS } from '@/design-system/tokens/input';
import { initialFormState } from '@/lib/form-state';
import { createCompanyAction } from '@/app/painel/configuracoes/actions/company-actions';
import { CnpjField } from '@/app/painel/components/cnpj-field';
import { ExistingProductLinkFields } from './existing-product-link-fields';
import { InlineProductCreateFields } from './inline-product-create-fields';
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
  const [productMode, setProductMode] = useState<'none' | 'existing' | 'new'>('none');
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
            placeholder="Ex: KHROMA SPE Segurança Ltda."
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

      <div className="flex flex-col gap-2 pt-2 border-t border-[var(--border-subtle)]">
        <span className="block text-xs font-semibold text-[var(--text-secondary)]">Vínculo com Produto / Serviço (Opcional)</span>
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg border border-[var(--border-default)] bg-[var(--surface-inset)]">
          <button
            type="button"
            onClick={() => { setProductMode('none'); setSelectedProductId(''); }}
            className={`py-1.5 px-2 rounded text-xs font-semibold transition-colors ${
              productMode === 'none' ? 'bg-[var(--color-primary)] text-[var(--color-primary-contrast)] shadow-2xs font-bold' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Apenas SPE
          </button>
          <button
            type="button"
            onClick={() => setProductMode('existing')}
            className={`py-1.5 px-2 rounded text-xs font-semibold transition-colors ${
              productMode === 'existing' ? 'bg-[var(--color-primary)] text-[var(--color-primary-contrast)] shadow-2xs font-bold' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Vincular Existente
          </button>
          <button
            type="button"
            onClick={() => setProductMode('new')}
            className={`py-1.5 px-2 rounded text-xs font-semibold transition-colors ${
              productMode === 'new' ? 'bg-[var(--color-primary)] text-[var(--color-primary-contrast)] shadow-2xs font-bold' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            + Criar Novo Produto
          </button>
        </div>
      </div>

      {productMode === 'existing' && (
        <ExistingProductLinkFields products={products} links={links} selectedProductId={selectedProductId} onProductChange={setSelectedProductId} fieldErrors={state.fieldErrors} />
      )}
      {productMode === 'new' && <InlineProductCreateFields values={values} fieldErrors={state.fieldErrors} />}

      <FormFeedback ok={state.ok} message={state.message} />
      <div className="flex items-center justify-end gap-3 border-t border-[var(--border-subtle)] pt-3">
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? 'Processando…' : productMode === 'new' ? 'Cadastrar SPE & Criar Produto' : productMode === 'existing' ? 'Cadastrar Empresa & Vincular' : 'Cadastrar Empresa'}
        </Button>
      </div>
    </form>
  );
}
