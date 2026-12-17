'use client';

import type { LinkDto, ParticipationDto, PriceDto, ProductDto } from '@/app/painel/configuracoes/dto';
import { ProductDetailsActorDistributionBox } from './product-details-actor-distribution-box';
import { ProductDetailsComodatoPricesBox } from './product-details-comodato-prices-box';
import { ProductDetailsServicesBox } from './product-details-services-box';

export function ProductDetailsRow({
  product,
  productPrices,
  productLinks,
  productParticipations,
}: {
  readonly product: ProductDto;
  readonly productPrices: readonly PriceDto[];
  readonly productLinks: readonly LinkDto[];
  readonly productParticipations: readonly ParticipationDto[];
}) {
  return (
    <tr className="bg-[var(--color-surface-subtle)]/40 text-xs">
      <td colSpan={7} className="border-y border-[var(--color-border-subtle)] p-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <ProductDetailsServicesBox product={product} />
          <ProductDetailsComodatoPricesBox
            pricesByTerm={product.pricesByTerm}
            productPrices={productPrices}
          />
          <ProductDetailsActorDistributionBox
            productLinks={productLinks}
            productParticipations={productParticipations}
          />
        </div>
      </td>
    </tr>
  );
}
