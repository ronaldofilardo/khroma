'use client';

import { useState } from 'react';
import type { LinkDto, ParticipationDto, PriceDto, ProductDto } from '@/app/painel/configuracoes/dto';
import { ProductDetailsRow } from './product-details-row';
import { ProductTermPriceCell } from './ProductTermPriceCell';
import {
  ProductIdentityCell,
  ProductRepassesCell,
  ProductSpeCell,
} from './product-row-cells';
import { ProductActionsCell } from './product-actions-cell';
import { computeProductRowMetrics } from './product-row-metrics';

export function ProductRow({
  product,
  prices,
  links,
  participations,
  onEdit,
  onToggleActive,
  onDelete,
}: {
  readonly product: ProductDto;
  readonly prices: readonly PriceDto[];
  readonly links: readonly LinkDto[];
  readonly participations: readonly ParticipationDto[];
  readonly onEdit: (product: ProductDto) => void;
  readonly onToggleActive: (product: ProductDto) => void;
  readonly onDelete: (product: ProductDto) => void;
}) {
  const [showDetails, setShowDetails] = useState(false);
  const metrics = computeProductRowMetrics(product.id, prices, links, participations);

  return (
    <>
      <tr className="hover:bg-[var(--color-surface-subtle)]/70 text-xs transition-colors border-b border-[var(--color-border-subtle)]">
        <td className="py-3 px-3 font-mono font-bold text-[var(--status-info-text)] whitespace-nowrap">
          {product.code}
        </td>
        <ProductIdentityCell product={product} />
        <ProductTermPriceCell currentPrice={metrics.currentPrice} pricesByTerm={product.pricesByTerm} />
        <ProductSpeCell productLinks={metrics.productLinks} />
        <ProductRepassesCell
          totalRepasses={metrics.totalRepasses}
          supplierComodato={metrics.supplierComodato}
          saldoKhroma={metrics.saldoKhroma}
        />
        <td className="py-3 px-3">
          <span
            className={`rounded px-1.5 py-0.5 text-xs font-semibold border ${
              product.active
                ? 'bg-[var(--status-active-surface)] text-[var(--status-active-text)] border-[var(--status-active-border)]'
                : 'bg-[var(--surface-subtle)] text-[var(--color-text-primary)] border-[var(--border-strong)]'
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
          onToggleActive={onToggleActive}
          onDelete={onDelete}
        />
      </tr>
      {showDetails && (
        <ProductDetailsRow
          product={product}
          productPrices={metrics.productPrices}
          productLinks={links.filter((link) => link.productId === product.id)}
          productParticipations={metrics.productParticipations}
        />
      )}
    </>
  );
}
