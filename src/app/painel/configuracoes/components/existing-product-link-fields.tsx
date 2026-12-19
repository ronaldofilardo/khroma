'use client';

import { Label } from '@/design-system/typography/label';
import { FieldError } from '@/design-system/primitives/form-feedback';
import { INPUT_CLASS } from '@/design-system/tokens/input';
import { CompanyProductReplacementWarning } from './company-replacement-warning';
import type { LinkDto, ProductDto } from '@/app/painel/configuracoes/dto';

export function ExistingProductLinkFields({
  products,
  links,
  selectedProductId,
  onProductChange,
  fieldErrors,
}: {
  readonly products: readonly ProductDto[];
  readonly links: readonly LinkDto[];
  readonly selectedProductId: string;
  readonly onProductChange: (id: string) => void;
  readonly fieldErrors?: Readonly<Record<string, readonly string[]>>;
}) {
  const existingLink = links.find((link) => link.productId === selectedProductId && link.vigent);
  const selectedProduct = products.find((prod) => prod.id === selectedProductId);

  return (
    <div className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-inset)] p-3.5 flex flex-col gap-3 text-xs">
      <div className="border-b border-[var(--border-subtle)] pb-1.5">
        <span className="block text-xs font-semibold text-[var(--text-primary)]">
          Vincular Produto Já Existente no Catálogo
        </span>
        <span className="text-[11px] text-[var(--text-secondary)]">
          Selecione o produto que esta concessionária irá operar e defina os repasses de comodato e licença.
        </span>
      </div>

      <div>
        <Label htmlFor="comp-product">Produto / Serviço Operado por Esto Fornecedor</Label>
        <select
          id="comp-product"
          name="productId"
          value={selectedProductId}
          onChange={(event) => onProductChange(event.target.value)}
          className={`${INPUT_CLASS} mt-1`}
        >
          <option value="">Selecione um produto do catálogo…</option>
          {products.map((prod) => (
            <option key={prod.id} value={prod.id}>{prod.code} — {prod.name}</option>
          ))}
        </select>
        {selectedProduct && (
          <div className="mt-1 flex items-center gap-2 text-[11px] text-[var(--text-secondary)]">
            <span className="font-medium text-[var(--text-primary)]">Classificação:</span>
            <span>{selectedProduct.isHardware ? 'Hardware Khroma' : 'Serviço Plataforma'}</span>
            {selectedProduct.hasComodato && <span className="text-[var(--status-pending-text)] font-semibold">• Comodato Ativo</span>}
          </div>
        )}
      </div>

      {existingLink && (
        <CompanyProductReplacementWarning existingLink={existingLink} errorMessage={fieldErrors?.['confirmReplacement']?.[0]} />
      )}

      {selectedProductId !== '' && !existingLink && (
        <div className="rounded border border-[var(--status-info-border)] bg-[var(--status-info-surface)] p-2 text-[11px] text-[var(--status-info-text)]">
          Primeira concessão: este produto ainda não possui concessionária vinculada. Esta empresa assumirá a vigência inicial.
        </div>
      )}

      {selectedProductId !== '' && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 pt-1 border-t border-[var(--border-subtle)]">
          <div>
            <Label htmlFor="comp-repass">Custo Comodato Fornecedor (Hardware R$)</Label>
            <input id="comp-repass" name="repassAmount" inputMode="decimal" placeholder="0,00" className={`${INPUT_CLASS} mt-1 font-semibold`} />
            <FieldError message={fieldErrors?.['repassAmount']?.[0]} />
          </div>
          <div>
            <Label htmlFor="comp-spe-share">Repasse Operação Fornecedor (Licença R$)</Label>
            <input id="comp-spe-share" name="supplierShareAmount" inputMode="decimal" placeholder="0,00" className={`${INPUT_CLASS} mt-1 font-semibold`} />
            <FieldError message={fieldErrors?.['supplierShareAmount']?.[0]} />
          </div>
        </div>
      )}
    </div>
  );
}
