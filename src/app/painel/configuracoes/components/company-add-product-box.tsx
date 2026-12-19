'use client';

import { ExistingProductLinkFields } from './existing-product-link-fields';
import { InlineProductCreateFields } from './inline-product-create-fields';
import type { LinkDto, ProductDto } from '@/app/painel/configuracoes/dto';

export function CompanyAddProductBox({
  addMode,
  setAddMode,
  products,
  links,
  selectedProductId,
  setSelectedProductId,
  values,
  fieldErrors,
}: {
  readonly addMode: 'existing' | 'new';
  readonly setAddMode: (mode: 'existing' | 'new') => void;
  readonly products: readonly ProductDto[];
  readonly links: readonly LinkDto[];
  readonly selectedProductId: string;
  readonly setSelectedProductId: (id: string) => void;
  readonly values?: Readonly<Record<string, string>>;
  readonly fieldErrors?: Readonly<Record<string, readonly string[]>>;
}) {
  return (
    <div className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] p-3.5 flex flex-col gap-3 mt-1 shadow-xs">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2 flex-wrap gap-2">
        <span className="font-bold text-[var(--text-primary)] text-xs flex items-center gap-1.5">
          <span className="text-[var(--status-active-text)] font-black">+</span> Vincular ou Criar Produto para Esto Fornecedor
        </span>
        <div className="flex gap-1 p-0.5 rounded border border-[var(--border-default)] bg-[var(--surface-inset)]">
          <button
            type="button"
            onClick={() => setAddMode('existing')}
            className={`text-[11px] px-2 py-0.5 rounded font-semibold transition-colors ${
              addMode === 'existing'
                ? 'bg-[var(--color-primary)] text-[var(--color-primary-contrast)] font-bold shadow-2xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Vincular Existente
          </button>
          <button
            type="button"
            onClick={() => setAddMode('new')}
            className={`text-[11px] px-2 py-0.5 rounded font-semibold transition-colors ${
              addMode === 'new'
                ? 'bg-[var(--color-primary)] text-[var(--color-primary-contrast)] font-bold shadow-2xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            + Criar Novo Produto
          </button>
        </div>
      </div>

      {addMode === 'existing' ? (
        <ExistingProductLinkFields
          products={products}
          links={links}
          selectedProductId={selectedProductId}
          onProductChange={setSelectedProductId}
          fieldErrors={fieldErrors}
        />
      ) : (
        <InlineProductCreateFields values={values} fieldErrors={fieldErrors} />
      )}

      <span className="text-[10px] text-[var(--text-muted)] italic">
        * Ao salvar, a associação é refletida automaticamente na aba &quot;Produtos &amp; Serviços&quot; e no catálogo geral.
      </span>
    </div>
  );
}
