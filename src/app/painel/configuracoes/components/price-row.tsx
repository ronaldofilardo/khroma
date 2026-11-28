'use client';

import { useState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { formatMoney } from '@/lib/format';
import type { ParticipationDto, PriceDto, ProductDto } from '@/app/painel/configuracoes/dto';
import { ProductRepassesSubTable } from './product-repasses-table';
import { PriceHistoryRows } from './price-history-rows';
import { InlinePriceUpdateForm } from './inline-price-update-form';

export function InlinePriceRow({
  product,
  currentPrice,
  historyPrices,
  productParticipations,
  onAddRule,
}: {
  readonly product: ProductDto;
  readonly currentPrice?: PriceDto;
  readonly historyPrices: readonly PriceDto[];
  readonly productParticipations: readonly ParticipationDto[];
  readonly onAddRule: (productId: string) => void;
}) {
  const [showHistory, setShowHistory] = useState(false);
  const [showRepasses, setShowRepasses] = useState(true);

  return (
    <>
      <tr className="hover:bg-gray-50/70">
        <td className="py-3 px-3 font-mono text-xs font-bold text-indigo-900">{product.code}</td>
        <td className="py-3 px-3 font-medium text-gray-900">
          <div>{product.name}</div>
          <div className="mt-0.5 flex items-center gap-1 text-[10px]">
            <span className={`rounded px-1 font-semibold ${product.isHardware ? 'bg-purple-100 text-purple-800' : 'bg-blue-50 text-blue-700'}`}>
              {product.isHardware ? 'Hardware Khroma' : 'Serviço Plataforma'}
            </span>
            {product.hasComodato && (
              <span className="rounded bg-amber-100 px-1 font-semibold text-amber-800">
                Comodato {product.comodatoMonths ? `(${product.comodatoMonths}m)` : ''}
              </span>
            )}
          </div>
        </td>
        <td className="py-3 px-3">
          {currentPrice ? (
            <span className="rounded bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-900 text-xs">
              {formatMoney(currentPrice.amount)}/mês
            </span>
          ) : (
            <span className="rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-900">Sem preço vigente</span>
          )}
        </td>
        <td className="py-3 px-3" colSpan={2}>
          <InlinePriceUpdateForm productId={product.id} currentPrice={currentPrice} />
        </td>
        <td className="py-3 px-3 text-right">
          <div className="flex items-center justify-end gap-1">
            <Button
              type="button"
              size="sm"
              variant={showRepasses ? 'solid' : 'outline'}
              className="text-xs"
              onClick={() => setShowRepasses((prev) => !prev)}
            >
              Repasses ({productParticipations.length})
            </Button>
            {historyPrices.length > 0 && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="text-xs"
                onClick={() => setShowHistory((prev) => !prev)}
              >
                {showHistory ? 'Ocultar' : `Histórico (${historyPrices.length})`}
              </Button>
            )}
          </div>
        </td>
      </tr>
      {showHistory && <PriceHistoryRows productName={product.name} historyPrices={historyPrices} />}
      {showRepasses && (
        <ProductRepassesSubTable
          product={product}
          currentPrice={currentPrice}
          participations={productParticipations}
          onAddRule={onAddRule}
        />
      )}
    </>
  );
}

