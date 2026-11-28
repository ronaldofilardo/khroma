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
          <span className="rounded bg-indigo-100 px-2 py-0.5 font-mono text-xs font-bold text-indigo-900">
            {product.code}
          </span>
          <span className="font-semibold text-gray-900">{product.name}</span>
          <span
            className={
              activeLinks.length > 0
                ? 'rounded bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800'
                : 'rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800'
            }
          >
            {activeLinks.length === 0
              ? 'Nenhuma SPE ativa'
              : `${activeLinks.length} SPE${activeLinks.length > 1 ? 's' : ''} vinculada${activeLinks.length > 1 ? 's' : ''}`}
          </span>
        </div>
        <Button size="sm" variant="outline" onClick={() => onAddLink(product.id)}>
          + Vincular SPE
        </Button>
      </div>

      <div className="mt-3 overflow-x-auto">
        {productLinks.length === 0 ? (
          <Text tone="muted" className="text-xs">
            Nenhuma empresa responsável (SPE) vinculada a este produto.
          </Text>
        ) : (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b text-gray-500">
                <th className="pb-2 font-medium">Empresa Responsável (SPE)</th>
                <th className="pb-2 font-medium">Repasse Comodato</th>
                <th className="pb-2 font-medium">Início Vigência</th>
                <th className="pb-2 font-medium">Término Vigência</th>
                <th className="pb-2 font-medium">Situação</th>
                <th className="pb-2 font-medium text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {productLinks.map((link) => (
                <tr key={link.id} className="hover:bg-white/50">
                  <td className="py-2.5 font-medium text-gray-900">{link.companyName}</td>
                  <td className="py-2.5 font-mono text-xs font-semibold text-gray-800">
                    {formatMoney(link.repassAmount)}
                  </td>
                  <td className="py-2.5 text-gray-600">{formatDate(link.validFrom)}</td>
                  <td className="py-2.5 text-gray-600">
                    {link.validTo === null ? 'Aberta (Vigente)' : formatDate(link.validTo)}
                  </td>
                  <td className="py-2.5">
                    <span
                      className={
                        link.vigent
                          ? 'rounded bg-emerald-100 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-800'
                          : 'rounded bg-gray-200 px-1.5 py-0.5 text-[11px] text-gray-700'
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
