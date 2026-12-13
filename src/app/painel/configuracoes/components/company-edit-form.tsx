'use client';

import { useState, useEffect, useActionState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { initialFormState } from '@/lib/form-state';
import { updateCompanyAction } from '@/app/painel/configuracoes/actions/company-actions';
import { CompanyIdentityFields, CompanyLinkedProducts } from './company-edit-identity-fields';
import { CompanyAddProductBox } from './company-add-product-box';
import type { CompanyDto, LinkDto, ParticipationDto, ProductDto } from '@/app/painel/configuracoes/dto';

export function CompanyEditForm({
  company, products, links, participations = [], onSuccess, onClose,
}: {
  readonly company: CompanyDto;
  readonly products: readonly ProductDto[];
  readonly links: readonly LinkDto[];
  readonly participations?: readonly ParticipationDto[];
  readonly onSuccess?: () => void;
  readonly onClose: () => void;
}) {
  const [state, formAction, pending] = useActionState(updateCompanyAction, initialFormState);
  const companyLinks = links.filter((link) => link.companyId === company.id && link.vigent);
  const [showAddProduct, setShowAddProduct] = useState(companyLinks.length === 0);
  const [addMode, setAddMode] = useState<'existing' | 'new'>('existing');
  const [selectedProductId, setSelectedProductId] = useState('');

  useEffect(() => {
    if (state.ok) {
      const timer = setTimeout(() => onSuccess?.(), 700);
      return () => clearTimeout(timer);
    }
  }, [state.ok, onSuccess]);

  return (
    <form action={formAction} className="flex flex-col gap-4 text-xs">
      <input type="hidden" name="companyId" value={company.id} />
      <CompanyIdentityFields company={company} state={state} />

      <label className="flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          name="active"
          value="true"
          defaultChecked={company.active}
          className="rounded border-[var(--border-default)] text-[var(--status-active-text)] focus:ring-[var(--status-active-text)]"
        />
        <span className="font-bold text-[var(--text-primary)]">Empresa Ativa no Sistema</span>
      </label>

      <div className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-inset)] p-3.5 flex flex-col gap-3">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2 flex-wrap gap-2">
          <span className="font-bold text-[var(--text-primary)] uppercase tracking-wider text-[11px]">
            Produtos Atualmente sob Operação Desta SPE ({companyLinks.length})
          </span>
          <Button type="button" size="sm" variant={showAddProduct ? 'outline' : 'solid'} onClick={() => setShowAddProduct((prev) => !prev)} className="text-xs py-1 px-3">
            {showAddProduct ? 'Ocultar Adição' : '+ Adicionar Produto à SPE'}
          </Button>
        </div>

        {companyLinks.length === 0 && !showAddProduct && (
          <div className="flex flex-col gap-2 py-2 text-center items-center">
            <span className="text-[11px] text-[var(--text-secondary)]">Nenhum produto vinculado no momento.</span>
            <Button type="button" size="sm" variant="outline" onClick={() => setShowAddProduct(true)} className="text-xs">
              + Adicionar Primeiro Produto
            </Button>
          </div>
        )}

        <CompanyLinkedProducts companyLinks={companyLinks} participations={participations} />

        {showAddProduct && (
          <CompanyAddProductBox
            addMode={addMode}
            setAddMode={setAddMode}
            products={products}
            links={links}
            selectedProductId={selectedProductId}
            setSelectedProductId={setSelectedProductId}
            values={state.values}
            fieldErrors={state.fieldErrors}
          />
        )}
      </div>

      <FormFeedback ok={state.ok} message={state.message} />
      <div className="flex items-center justify-end gap-3 border-t border-[var(--border-subtle)] pt-3">
        <Button type="button" variant="outline" size="sm" onClick={onClose}>Cancelar</Button>
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? 'Salvando…' : showAddProduct ? 'Salvar Alterações & Adicionar Produto' : 'Salvar Alterações da SPE'}
        </Button>
      </div>
    </form>
  );
}
