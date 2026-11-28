'use client';

import { formatMoney } from '@/lib/format';
import type { LinkDto, ParticipationDto, PriceDto, ProductDto } from '@/app/painel/configuracoes/dto';
import { ProductDetailsServicesBox } from './product-details-services-box';

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}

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
      <td colSpan={7} className="p-4 border-y border-[var(--color-border-subtle)]">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <ProductDetailsServicesBox product={product} />
          <div className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-2.5">
            <span className="font-semibold text-[var(--color-text-primary)] text-[11px] block mb-1.5 border-b border-[var(--color-border-subtle)] pb-1">
              Histórico de Preços ({productPrices.length}):
            </span>
            {productPrices.length === 0 ? (
              <span className="text-[var(--color-text-muted)] text-[11px]">Nenhum preço cadastrado.</span>
            ) : (
              <div className="flex flex-col gap-1 text-[11px]">
                {productPrices.map((historyPrice) => (
                  <div key={historyPrice.id} className="flex justify-between items-center text-[var(--color-text-secondary)]">
                    <span className="font-mono font-medium text-[var(--color-text-primary)]">{formatMoney(historyPrice.amount)}</span>
                    <span>
                      {formatDate(historyPrice.validFrom)} →{' '}
                      {historyPrice.validTo ? formatDate(historyPrice.validTo) : 'aberta'}
                    </span>
                    <span className={historyPrice.vigent ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-[var(--color-text-muted)]'}>
                      {historyPrice.vigent ? 'Vigente' : 'Encerrado'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-2.5">
            <span className="font-semibold text-[var(--color-text-primary)] text-[11px] block mb-1.5 border-b border-[var(--color-border-subtle)] pb-1">
              Fornecedores SPE ({productLinks.length}):
            </span>
            {productLinks.length === 0 ? (
              <span className="text-[var(--color-text-muted)] text-[11px]">Nenhuma SPE vinculada.</span>
            ) : (
              <div className="flex flex-col gap-1 text-[11px]">
                {productLinks.map((link) => (
                  <div key={link.id} className="flex justify-between items-center text-[var(--color-text-secondary)]">
                    <span className="font-medium text-[var(--color-text-primary)]">{link.companyName}</span>
                    <span className="font-mono">{formatMoney(link.repassAmount)}</span>
                    <span className={link.vigent ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-[var(--color-text-muted)]'}>
                      {link.vigent ? 'Vigente' : 'Encerrado'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-2.5">
            <span className="font-semibold text-[var(--color-text-primary)] text-[11px] block mb-1.5 border-b border-[var(--color-border-subtle)] pb-1">
              Regras de Repasse R$ ({productParticipations.length}):
            </span>
            {productParticipations.length === 0 ? (
              <span className="text-[var(--color-text-muted)] text-[11px]">Nenhum repasse cadastrado.</span>
            ) : (
              <div className="flex flex-col gap-1 text-[11px]">
                {productParticipations.map((rule) => (
                  <div key={rule.id} className="flex justify-between items-center text-[var(--color-text-secondary)]">
                    <span className="font-medium text-[var(--color-text-primary)]">{rule.role} ({rule.actor})</span>
                    <span className="font-mono font-semibold">{formatMoney(rule.shareAmount)}</span>
                    <span className={rule.usable ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-amber-600 dark:text-amber-400 font-medium'}>
                      {rule.usable ? 'Em uso' : rule.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </td>
    </tr>
  );
}
