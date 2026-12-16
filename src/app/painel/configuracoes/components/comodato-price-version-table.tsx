'use client';

import type { ProductDto } from '@/app/painel/configuracoes/dto';
import type { ComodatoDraftRow } from './use-comodato-price-version-state';
import { ComodatoPriceVersionRow } from './comodato-price-version-row';

export function ComodatoPriceVersionTable({
  products,
  rows,
  fixedRepassesByProduct,
  isRowChanged,
  onUpdateCell,
}: {
  readonly products: readonly ProductDto[];
  readonly rows: Readonly<Record<string, ComodatoDraftRow>>;
  readonly fixedRepassesByProduct: ReadonlyMap<string, number>;
  readonly isRowChanged: (productId: string) => boolean;
  readonly onUpdateCell: (productId: string, field: 'price24' | 'price36' | 'price48', raw: string) => void;
}) {
  return (
    <div className="max-h-[46dvh] overflow-auto rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)]">
      <table className="w-full text-left text-xs">
        <thead className="sticky top-0 z-10 bg-[var(--color-surface-subtle)] border-b border-[var(--color-border-subtle)] text-[var(--color-text-secondary)]">
          <tr>
            <th className="py-2 px-3 font-semibold">Código</th>
            <th className="py-2 px-3 font-semibold">Produto / Serviço</th>
            <th className="py-2 px-3 font-semibold text-right">Repasses Fixos</th>
            <th className="py-2 px-3 font-semibold">24 meses (R$)</th>
            <th className="py-2 px-3 font-semibold">36 meses (R$)</th>
            <th className="py-2 px-3 font-semibold">48 meses (R$)</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--color-border-subtle)]">
          {products.length === 0 ? (
            <tr>
              <td colSpan={6} className="p-4 text-center text-[var(--color-text-secondary)]">
                Nenhum produto ou serviço encontrado para o filtro informado.
              </td>
            </tr>
          ) : (
            products.map((prod) => (
              <ComodatoPriceVersionRow
                key={prod.id}
                product={prod}
                row={rows[prod.id]}
                fixedRepass={fixedRepassesByProduct.get(prod.id) ?? 0}
                changed={isRowChanged(prod.id)}
                onUpdateCell={onUpdateCell}
              />
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
