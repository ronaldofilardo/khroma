'use client';

import { formatMoney } from '@/lib/format';
import type { PriceDto } from '@/app/painel/configuracoes/dto';
import type { TermPricesMap } from '@/modules/catalog/domain/contract-term-rules';

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}

const TERM_COLUMNS = [
  { term: 24, label: '24 meses' },
  { term: 36, label: '36 meses' },
  { term: 48, label: '48 meses' },
] as const;

export function ProductDetailsComodatoPricesBox({
  pricesByTerm,
  productPrices,
}: {
  readonly pricesByTerm?: TermPricesMap;
  readonly productPrices: readonly PriceDto[];
}) {
  return (
    <div className="flex flex-col gap-2.5 rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-2.5">
      <div>
        <span className="mb-1.5 block border-b border-[var(--color-border-subtle)] pb-1 text-[11px] font-semibold text-[var(--color-text-primary)]">
          Comodato [Prazo] Vigente:
        </span>
        <div className="grid grid-cols-3 gap-1.5">
          {TERM_COLUMNS.map((column) => {
            const amount = pricesByTerm?.[column.term];
            return (
              <div
                key={column.term}
                className="flex flex-col rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-2 py-1 text-center"
              >
                <span className="text-[10px] font-semibold text-[var(--color-text-secondary)]">
                  {column.label}
                </span>
                <span className="font-mono text-[11px] font-bold text-[var(--color-text-primary)]">
                  {amount !== null && amount !== undefined ? formatMoney(amount) : '—'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div>
        <span className="mb-1.5 block border-b border-[var(--color-border-subtle)] pb-1 text-[11px] font-semibold text-[var(--color-text-primary)]">
          Histórico de Preços ({productPrices.length}):
        </span>
        {productPrices.length === 0 ? (
          <span className="text-[11px] text-[var(--color-text-muted)]">Nenhum preço cadastrado.</span>
        ) : (
          <div className="flex max-h-36 flex-col gap-1 overflow-y-auto pr-1 text-[11px]">
            {productPrices.map((historyPrice) => (
              <div
                key={historyPrice.id}
                className="flex items-center justify-between gap-2 text-[var(--color-text-secondary)]"
              >
                <div className="flex items-center gap-1.5">
                  <span className="rounded bg-[var(--color-surface-subtle)] px-1 py-0.5 font-mono text-[10px] font-semibold text-[var(--color-text-primary)]">
                    {historyPrice.termMonths ?? 24}m
                  </span>
                  <span className="font-mono font-medium text-[var(--color-text-primary)]">
                    {formatMoney(historyPrice.amount)}
                  </span>
                </div>
                <span className="truncate">
                  {formatDate(historyPrice.validFrom)} →{' '}
                  {historyPrice.validTo ? formatDate(historyPrice.validTo) : 'aberta'}
                </span>
                <span
                  className={
                    historyPrice.vigent
                      ? 'font-bold text-[var(--status-active-text)]'
                      : 'text-[var(--color-text-muted)]'
                  }
                >
                  {historyPrice.vigent ? 'Vigente' : 'Encerrado'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
