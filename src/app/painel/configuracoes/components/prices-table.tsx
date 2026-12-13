'use client';

import type { ParticipationDto, PriceDto, ProductDto } from '@/app/painel/configuracoes/dto';
import { InlinePriceRow } from './price-row';

export function PricesTable({
  products,
  prices,
  participations,
  onAddRule,
}: {
  readonly products: readonly ProductDto[];
  readonly prices: readonly PriceDto[];
  readonly participations: readonly ParticipationDto[];
  readonly onAddRule: (productId?: string) => void;
}) {
  return (
    <div className="overflow-x-auto rounded border border-[var(--border-subtle)]">
      <table className="w-full text-left text-xs">
        <thead className="bg-[var(--surface-subtle)] border-b text-[var(--color-text-secondary)]">
          <tr>
            <th className="py-2.5 px-3 font-semibold">Código</th>
            <th className="py-2.5 px-3 font-semibold">Produto / Serviço</th>
            <th className="py-2.5 px-3 font-semibold">Preço Vigente</th>
            <th className="py-2.5 px-3 font-semibold" colSpan={2}>
              Editar Valor Mensal Diretamente no Campo
            </th>
            <th className="py-2.5 px-3 font-semibold text-right">Painéis</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border-strong)]">
          {products.length === 0 ? (
            <tr>
              <td colSpan={6} className="p-4 text-center text-[var(--color-text-secondary)]">
                Nenhum produto cadastrado no catálogo.
              </td>
            </tr>
          ) : (
            products.map((product) => {
              const productPrices = prices.filter((price) => price.productId === product.id);
              const currentPrice = productPrices.find((price) => price.vigent);
              const productParticipations = participations.filter(
                (rule) => rule.productId === product.id,
              );
              return (
                <InlinePriceRow
                  key={product.id}
                  product={product}
                  currentPrice={currentPrice}
                  historyPrices={productPrices}
                  productParticipations={productParticipations}
                  onAddRule={onAddRule}
                />
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
