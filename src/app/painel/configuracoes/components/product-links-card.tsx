'use client';

import { Text } from '@/design-system/typography/text';
import { Button } from '@/design-system/primitives/button';
import { formatMoney } from '@/lib/format';
import type { LinkDto, ProductDto } from '@/app/painel/configuracoes/dto';
import { EndLinkForm } from './end-link-form';

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}

export function ProductLinksCard({
  product,
  productLinks,
  onAddLink,
}: {
  readonly product: ProductDto;
  readonly productLinks: readonly LinkDto[];
  readonly onAddLink: (productId: string) => void;
}) {
  const activeLinks = productLinks.filter((link) => link.vigent);

  return (
    <div className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border-subtle)] pb-3">
        <div className="flex items-center gap-2">
          <span className="rounded bg-[var(--status-info-surface)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--status-info-text)]">
            {product.code}
          </span>
          <span className="font-semibold text-[var(--color-text-primary)]">{product.name}</span>
          <span
            className={
              activeLinks.length > 0
                ? 'rounded bg-[var(--status-active-surface)] px-2 py-0.5 text-xs font-medium text-[var(--status-active-text)]'
                : 'rounded bg-[var(--status-pending-surface)] px-2 py-0.5 text-xs font-medium text-[var(--status-pending-text)]'
            }
          >
            {activeLinks.length === 0
              ? 'Nenhumo Fornecedor ativa'
              : `${activeLinks.length} Fornecedor${activeLinks.length > 1 ? 's' : ''} vinculada${activeLinks.length > 1 ? 's' : ''}`}
          </span>
        </div>
        <Button size="sm" variant="outline" onClick={() => onAddLink(product.id)}>
          + Vincular Fornecedor
        </Button>
      </div>

      <div className="mt-3 overflow-x-auto">
        {productLinks.length === 0 ? (
          <Text tone="muted" className="text-xs">
            Nenhuma empresa responsável (Fornecedor) vinculada a este produto.
          </Text>
        ) : (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b text-[var(--color-text-secondary)]">
                <th className="pb-2 font-medium">Empresa Responsável (Fornecedor)</th>
                <th className="pb-2 font-medium">Repasse Comodato</th>
                <th className="pb-2 font-medium">Início Vigência</th>
                <th className="pb-2 font-medium">Término Vigência</th>
                <th className="pb-2 font-medium">Situação</th>
                <th className="pb-2 font-medium text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-strong)]">
              {productLinks.map((link) => (
                <tr key={link.id} className="hover:bg-[var(--surface-card)]/50">
                  <td className="py-2.5 font-medium text-[var(--color-text-primary)]">{link.companyName}</td>
                  <td className="py-2.5 font-mono text-xs font-semibold text-[var(--color-text-primary)]">
                    {formatMoney(link.repassAmount)}
                  </td>
                  <td className="py-2.5 text-[var(--color-text-secondary)]">{formatDate(link.validFrom)}</td>
                  <td className="py-2.5 text-[var(--color-text-secondary)]">
                    {link.validTo === null ? 'Aberta (Vigente)' : formatDate(link.validTo)}
                  </td>
                  <td className="py-2.5">
                    <span
                      className={
                        link.vigent
                          ? 'rounded bg-[var(--status-active-surface)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--status-active-text)]'
                          : 'rounded bg-[var(--surface-inset)] px-1.5 py-0.5 text-[11px] text-[var(--color-text-primary)]'
                      }
                    >
                      {link.vigent ? 'Vigente' : 'Encerrado'}
                    </span>
                  </td>
                  <td className="py-2.5 text-right">
                    {link.vigent && <EndLinkForm linkId={link.id} />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
