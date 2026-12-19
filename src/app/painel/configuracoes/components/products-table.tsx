'use client';

import type { LinkDto, ParticipationDto, PriceDto, ProductDto } from '@/app/painel/configuracoes/dto';
import { ProductRow } from './product-row';

export function ProductsTable({
  products,
  prices,
  links,
  participations,
  onEdit,
  onToggleActive,
  onDelete,
}: {
  readonly products: readonly ProductDto[];
  readonly prices: readonly PriceDto[];
  readonly links: readonly LinkDto[];
  readonly participations: readonly ParticipationDto[];
  readonly onEdit: (product: ProductDto) => void;
  readonly onToggleActive: (product: ProductDto) => void;
  readonly onDelete: (product: ProductDto) => void;
}) {
  return (
    <div className="overflow-x-auto rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)]">
      <table className="w-full text-left text-xs">
        <thead className="bg-[var(--color-surface-subtle)] border-b border-[var(--color-border-subtle)] text-[var(--color-text-secondary)]">
          <tr>
            <th className="py-2.5 px-3 font-semibold">Código</th>
            <th className="py-2.5 px-3 font-semibold">Produto / Serviço</th>
            <th className="py-2.5 px-3 font-semibold">Preço Vigente</th>
            <th className="py-2.5 px-3 font-semibold">Fornecedor(es) Fornecedor</th>
            <th className="py-2.5 px-3 font-semibold">Repasses & Margem Khroma</th>
            <th className="py-2.5 px-3 font-semibold">Situação</th>
            <th className="py-2.5 px-3 font-semibold text-right">Ações</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--color-border-subtle)]">
          {products.length === 0 ? (
            <tr>
              <td colSpan={7} className="p-4 text-center text-[var(--color-text-secondary)]">
                Nenhum produto ou serviço cadastrado no catálogo.
              </td>
            </tr>
          ) : (
            products.map((product) => (
              <ProductRow
                key={product.id}
                product={product}
                prices={prices}
                links={links}
                participations={participations}
                onEdit={onEdit}
                onToggleActive={onToggleActive}
                onDelete={onDelete}
              />
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
