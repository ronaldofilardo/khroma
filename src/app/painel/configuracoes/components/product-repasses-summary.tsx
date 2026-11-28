'use client';

import { formatMoney } from '@/lib/format';

export function ProductRepassesSummary({
  priceAmount,
  totalRepasses,
}: {
  readonly priceAmount: number;
  readonly totalRepasses: number;
}) {
  const saldoSuporte = priceAmount - totalRepasses;
  const isExceeded = totalRepasses > priceAmount;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded bg-indigo-50 px-2 py-1 font-semibold text-indigo-900 border border-indigo-200">
          Preço da Licença: {formatMoney(priceAmount)}
        </span>
        <span className="rounded bg-gray-100 px-2 py-1 font-semibold text-gray-800 border border-gray-300">
          Repasses Fixos: {formatMoney(totalRepasses)}
        </span>
        <span
          className={`rounded px-2 py-1 font-bold border ${
            saldoSuporte >= 0
              ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
              : 'bg-rose-50 text-rose-900 border-rose-300'
          }`}
        >
          Margem Residual Khroma: {formatMoney(saldoSuporte)}
        </span>
      </div>

      {isExceeded && (
        <div className="rounded bg-rose-50 border border-rose-300 px-3 py-1.5 text-xs font-semibold text-rose-800">
          Aviso: A soma dos repasses fixos ({formatMoney(totalRepasses)}) excede o preço da licença (
          {formatMoney(priceAmount)}).
        </div>
      )}
    </div>
  );
}
