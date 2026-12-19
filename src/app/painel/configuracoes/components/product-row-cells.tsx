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
              ? 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] border-[var(--border-default)]'
              : 'bg-[var(--status-info-surface)] text-[var(--status-info-text)] border-[var(--status-info-border)]'
          }`}
        >
          {product.isHardware ? 'Hardware Khroma' : 'Serviço Plataforma'}
        </span>
        {product.hasComodato && (
          <span className="rounded bg-[var(--status-pending-surface)] text-[var(--status-pending-text)] px-1.5 py-0.5 text-[10px] font-semibold border border-[var(--status-pending-border)]">
            Comodato {product.comodatoMonths ? `(${product.comodatoMonths}m)` : ''}
          </span>
        )}
      </div>
    </td>
  );
}

export function ProductRepassesCell({
  totalRepasses,
  supplierComodato,
  saldoKhroma,
}: {
  readonly totalRepasses: number;
  readonly supplierComodato: number;
  readonly saldoKhroma: number;
}) {
  const totalDeducoes = totalRepasses + supplierComodato;
  return (
    <td className="py-3 px-3">
      <div className="flex flex-col gap-1 text-[11px]">
        <span className="text-[var(--color-text-secondary)]">
          {supplierComodato > 0
            ? `Deduções: ${formatMoney(totalDeducoes)} (Rep: ${formatMoney(totalRepasses)} + Com: ${formatMoney(supplierComodato)})`
            : `Repasses: ${formatMoney(totalRepasses)}`}
        </span>
        <span
          className={`rounded px-1.5 py-0.5 font-bold border self-start ${
            saldoKhroma >= 0
              ? 'bg-[var(--status-active-surface)] text-[var(--status-active-text)] border-[var(--status-active-border)]'
              : 'bg-[var(--status-danger-surface)] text-[var(--status-danger-text)] border-[var(--status-danger-border)]'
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
        <span className="text-[var(--color-text-muted)] text-[11px]">Nenhumo Fornecedor</span>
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
