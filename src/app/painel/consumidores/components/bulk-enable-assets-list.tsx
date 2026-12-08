'use client';

import type { AssetDto } from '@/app/painel/consumidores/dto';
import { formatMoney } from '@/app/painel/consumidores/utils/formatters';

/** Lista de equipamentos (com S/N) e serviços incluídos na ativação em lote. */
export function BulkEnableAssetsList({
  eligible,
  skippedCount,
}: {
  readonly eligible: readonly AssetDto[];
  readonly skippedCount: number;
}) {
  const totalMonthly = eligible.reduce((sum, asset) => sum + (asset.currentPrice ?? 0), 0);

  return (
    <div className="flex flex-col gap-3">
      <div className="max-h-60 overflow-y-auto flex flex-col gap-2 pr-1">
        {eligible.map((asset) => (
          <div
            key={asset.id}
            className="flex items-center justify-between gap-3 rounded-md border border-[var(--border-default)] bg-[var(--surface-inset)] p-2.5 text-xs"
          >
            <div className="flex flex-col gap-1 min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded bg-[var(--surface-subtle)] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[var(--text-secondary)]">
                  {asset.isHardware ? 'Equipamento' : 'Serviço'}
                </span>
                <span className="font-semibold text-[var(--text-primary)] truncate">
                  {asset.description}
                </span>
                {asset.serialNumber && (
                  <span className="rounded border border-indigo-400/50 bg-indigo-500/20 px-1.5 py-0.5 font-mono font-semibold text-indigo-100">
                    S/N: {asset.serialNumber}
                  </span>
                )}
              </div>
              <span className="text-[var(--text-secondary)] truncate">{asset.productLabel}</span>
            </div>
            <span className="shrink-0 font-mono font-semibold text-emerald-400">
              {asset.currentPrice !== null ? `${formatMoney(asset.currentPrice)}/mês` : '—'}
            </span>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs">
        <span className="font-medium text-emerald-200">
          Valor mensal adicionado ({eligible.length} licença(s)):
        </span>
        <strong className="font-mono text-sm font-bold text-emerald-300">
          {formatMoney(totalMonthly)}/mês
        </strong>
      </div>

      {skippedCount > 0 && (
        <div className="rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          {skippedCount} licença(s) desligada(s) não incluída(s) por pendência (sem S/N, sem preço
          vigente, bloqueada ou aguardando equipamento pai).
        </div>
      )}
    </div>
  );
}
