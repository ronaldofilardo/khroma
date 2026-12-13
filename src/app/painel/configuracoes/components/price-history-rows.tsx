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
    <tr className="bg-[var(--surface-subtle)] text-xs">
      <td colSpan={6} className="p-3">
        <div className="font-semibold text-[var(--color-text-primary)] mb-1">
          Histórico de Preços de Licença — {productName}:
        </div>
        <div className="flex flex-col gap-1">
          {historyPrices.map((historyPrice) => (
            <div key={historyPrice.id} className="flex items-center gap-3 text-[var(--color-text-secondary)]">
              <span className="font-mono font-medium text-[var(--color-text-primary)]">
                {formatMoney(historyPrice.amount)}/mês
              </span>
              <span>
                Vigência: {formatDate(historyPrice.validFrom)} →{' '}
                {historyPrice.validTo === null ? 'aberta' : formatDate(historyPrice.validTo)}
              </span>
              <span
                className={
                  historyPrice.vigent
                    ? 'rounded bg-[var(--status-active-surface)] px-1.5 text-[10px] text-[var(--status-active-text)]'
                    : 'rounded bg-[var(--surface-inset)] px-1.5 text-[10px] text-[var(--color-text-primary)]'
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
