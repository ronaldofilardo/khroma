'use client';

import { formatMoney } from '@/lib/format';
import type { LinkDto, ProductDto } from '@/app/painel/configuracoes/dto';

export function ProductIdentityCell({ product }: { readonly product: ProductDto }) {
  return (
    <td className="py-3 px-3">
      <div className="font-semibold text-[var(--color-text-primary)]">{product.name}</div>
      {product.description && (
        <div className="text-[11px] text-[var(--color-text-secondary)] truncate max-w-xs">
          {product.description}
        </div>
      )}
      <div className="mt-1 flex items-center gap-1.5 flex-wrap">
        <span
          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold border ${
            product.isHardware
              ? 'bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/20'
              : 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20'
          }`}
        >
          {product.isHardware ? 'Hardware Khroma' : 'Serviço Plataforma'}
        </span>
        {product.hasComodato && (
          <span className="rounded bg-amber-500/10 text-amber-700 dark:text-amber-300 px-1.5 py-0.5 text-[10px] font-semibold border border-amber-500/20">
            Comodato {product.comodatoMonths ? `(${product.comodatoMonths}m)` : ''}
          </span>
        )}
      </div>
    </td>
  );
}

export function ProductRepassesCell({
  totalRepasses,
  speComodato,
  saldoKhroma,
}: {
  readonly totalRepasses: number;
  readonly speComodato: number;
  readonly saldoKhroma: number;
}) {
  const totalDeducoes = totalRepasses + speComodato;
  return (
    <td className="py-3 px-3">
      <div className="flex flex-col gap-1 text-[11px]">
        <span className="text-[var(--color-text-secondary)]">
          {speComodato > 0
            ? `Deduções: ${formatMoney(totalDeducoes)} (Rep: ${formatMoney(totalRepasses)} + Com: ${formatMoney(speComodato)})`
            : `Repasses: ${formatMoney(totalRepasses)}`}
        </span>
        <span
          className={`rounded px-1.5 py-0.5 font-bold border self-start ${
            saldoKhroma >= 0
              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
              : 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30'
          }`}
        >
          Margem Khroma: {formatMoney(saldoKhroma)}
        </span>
      </div>
    </td>
  );
}

export function ProductSpeCell({
  productLinks,
}: {
  readonly productLinks: readonly LinkDto[];
}) {
  return (
    <td className="py-3 px-3">
      {productLinks.length === 0 ? (
        <span className="text-[var(--color-text-muted)] text-[11px]">Nenhuma SPE</span>
      ) : (
        <div className="flex flex-col gap-0.5">
          {productLinks.map((link) => (
            <div key={link.id} className="text-[11px] text-[var(--color-text-primary)] font-medium">
              {link.companyName}{' '}
              <span className="font-mono text-[var(--color-text-secondary)]">
                ({formatMoney(link.repassAmount)})
              </span>
            </div>
          ))}
        </div>
      )}
    </td>
  );
}
