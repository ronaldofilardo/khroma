'use client';

import { useState } from 'react';
import { formatMoney } from '@/lib/format';
import type { LinkDto, ParticipationDto, PriceDto, ProductDto } from '@/app/painel/configuracoes/dto';
import { ProductDetailsRow } from './product-details-row';
import {
  ProductIdentityCell,
  ProductRepassesCell,
  ProductSpeCell,
} from './product-row-cells';
import { ProductActionsCell } from './product-actions-cell';

export function ProductRow({
  product,
  prices,
  links,
  participations,
  onEdit,
}: {
  readonly product: ProductDto;
  readonly prices: readonly PriceDto[];
  readonly links: readonly LinkDto[];
  readonly participations: readonly ParticipationDto[];
  readonly onEdit: (product: ProductDto) => void;
}) {
  const [showDetails, setShowDetails] = useState(false);

  const productPrices = prices.filter((price) => price.productId === product.id);
  const currentPrice = productPrices.find((price) => price.vigent);
  const productLinks = links.filter((link) => link.productId === product.id && link.vigent);
  const productParticipations = participations.filter((rule) => rule.productId === product.id);
  const activeRules = productParticipations.filter((rule) => rule.usable);

  const priceAmount = currentPrice ? currentPrice.amount : 0;
  const currentLink = productLinks[0];
  const speComodato = currentLink ? currentLink.repassAmount : 0;
  const totalRepasses = activeRules.reduce(
    (acc, rule) => acc + (rule.shareAmount > 0 ? rule.shareAmount : 0),
    0,
  );
  const totalDeducoes = totalRepasses + speComodato;
  const saldoKhroma = priceAmount - totalDeducoes;

  return (
    <>
      <tr className="hover:bg-[var(--color-surface-subtle)]/70 text-xs transition-colors border-b border-[var(--color-border-subtle)]">
        <td className="py-3 px-3 font-mono font-bold text-blue-600 dark:text-blue-400">
          {product.code}
        </td>
        <ProductIdentityCell product={product} />
        <td className="py-3 px-3">
          {currentPrice ? (
            <span className="rounded bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 font-bold text-emerald-700 dark:text-emerald-300 text-xs">
              {formatMoney(currentPrice.amount)}/mês
            </span>
          ) : (
            <span className="rounded bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 text-[11px] text-amber-700 dark:text-amber-300">
              Sem preço vigente
            </span>
          )}
        </td>
        <ProductSpeCell productLinks={productLinks} />
        <ProductRepassesCell
          totalRepasses={totalRepasses}
          speComodato={speComodato}
          saldoKhroma={saldoKhroma}
        />
        <td className="py-3 px-3">
          <span
            className={`rounded px-1.5 py-0.5 text-[11px] font-semibold border ${
              product.active
                ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20'
                : 'bg-gray-500/10 text-gray-700 dark:text-gray-300 border-gray-500/20'
            }`}
          >
            {product.active ? 'Ativo' : 'Inativo'}
          </span>
        </td>
        <ProductActionsCell
          product={product}
          showDetails={showDetails}
          onEdit={onEdit}
          onToggleDetails={() => setShowDetails((prev) => !prev)}
        />
      </tr>
      {showDetails && (
        <ProductDetailsRow
          product={product}
          productPrices={productPrices}
          productLinks={links.filter((link) => link.productId === product.id)}
          productParticipations={productParticipations}
        />
      )}
    </>
  );
}
