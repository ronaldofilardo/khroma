'use client';

import type { AssetDto } from '@/app/painel/consumidores/dto';
import { formatMoney } from '@/app/painel/consumidores/utils/formatters';
import { formatAssetPriceLabel } from './asset-action-state';

type AssetPriceSummaryProps = {
  readonly asset: AssetDto;
  readonly canManage: boolean;
};

/** Preço base Khroma do ativo + badge de margem e valor final ao cliente. */
export function AssetPriceSummary({ asset, canManage }: AssetPriceSummaryProps) {
  const priceLabel = formatAssetPriceLabel(asset);
  const margin = canManage ? asset.activeMargin : null;

  return (
    <div className="mr-1 flex flex-wrap items-center gap-1.5">
      <span className="font-mono text-xs font-bold text-[var(--text-secondary)]">{priceLabel}</span>
      {margin && (
        <span
          title={`Custo Khroma ${priceLabel} + Margem ${margin.marginPercent.toFixed(2)}%`}
          className="rounded border border-[var(--status-active-border)] bg-[var(--status-active-surface)] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--status-active-text)]"
        >
          +{margin.marginPercent.toFixed(0)}% → {formatMoney(margin.finalClientAmount)}/mês
        </span>
      )}
    </div>
  );
}
