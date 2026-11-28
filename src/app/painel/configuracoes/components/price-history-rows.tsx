'use client';

import { formatMoney } from '@/lib/format';
import type { PriceDto } from '@/app/painel/configuracoes/dto';

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}

export function PriceHistoryRows({
  productName,
  historyPrices,
}: {
  readonly productName: string;
  readonly historyPrices: readonly PriceDto[];
}) {
  return (
    <tr className="bg-gray-50 text-xs">
      <td colSpan={6} className="p-3">
        <div className="font-semibold text-gray-700 mb-1">
          Histórico de Preços de Licença — {productName}:
        </div>
        <div className="flex flex-col gap-1">
          {historyPrices.map((historyPrice) => (
            <div key={historyPrice.id} className="flex items-center gap-3 text-gray-600">
              <span className="font-mono font-medium text-gray-800">
                {formatMoney(historyPrice.amount)}/mês
              </span>
              <span>
                Vigência: {formatDate(historyPrice.validFrom)} →{' '}
                {historyPrice.validTo === null ? 'aberta' : formatDate(historyPrice.validTo)}
              </span>
              <span
                className={
                  historyPrice.vigent
                    ? 'rounded bg-emerald-100 px-1.5 text-[10px] text-emerald-800'
                    : 'rounded bg-gray-200 px-1.5 text-[10px] text-gray-700'
                }
              >
                {historyPrice.vigent ? 'Vigente' : 'Encerrado'}
              </span>
            </div>
          ))}
        </div>
      </td>
    </tr>
  );
}
