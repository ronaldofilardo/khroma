'use client';

import { Button } from '@/design-system/primitives/button';
import { formatMoney } from '@/lib/format';
import type { CompanyDto, LinkDto, ParticipationDto } from '@/app/painel/configuracoes/dto';

export function CompanyCard({
  company,
  links,
  participations = [],
  onEdit,
}: {
  readonly company: CompanyDto;
  readonly links: readonly LinkDto[];
  readonly participations?: readonly ParticipationDto[];
  readonly onEdit: (company: CompanyDto) => void;
}) {
  const activeProducts = links.filter((link) => link.companyId === company.id && link.vigent);

  return (
    <div className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-card)] p-4 text-sm flex flex-col gap-3 shadow-xs transition-colors">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="font-bold text-base text-[var(--text-primary)] tracking-tight">
            {company.name}
          </span>
          <span
            className={
              company.active
                ? 'rounded-full bg-[var(--status-active-surface)] border border-[var(--status-active-border)] px-2.5 py-0.5 text-xs font-semibold text-[var(--status-active-text)]'
                : 'rounded-full bg-[var(--surface-subtle)] border border-[var(--border-strong)] px-2.5 py-0.5 text-xs font-semibold text-[var(--text-secondary)]'
            }
          >
            {company.active ? 'Ativa' : 'Inativa'}
          </span>
        </div>

        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => onEdit(company)}
          className="text-xs"
        >
          Editar Fornecedor
        </Button>
      </div>

      <div className="font-mono text-xs text-[var(--text-secondary)]">
        CNPJ: {company.documentMasked ?? '***'}
      </div>

      {activeProducts.length > 0 && (
        <div className="border-t border-[var(--border-subtle)] pt-2.5 flex flex-col gap-1.5 text-xs">
          <span className="text-xs font-semibold text-[var(--text-secondary)]">
            Produtos / Equipamentos Operados:
          </span>
          <div className="flex flex-wrap gap-2">
            {activeProducts.map((link) => {
              const supplierPart = participations.find(
                (rule) => rule.productId === link.productId && rule.actor === 'FORNECEDOR' && rule.usable,
              );
              return (
                <span
                  key={link.id}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[var(--surface-subtle)] px-2.5 py-1 border border-[var(--border-default)] text-xs font-medium text-[var(--text-primary)] shadow-2xs"
                >
                  <strong className="text-[var(--status-info-text)] font-mono font-bold">{link.productCode}</strong>
                  <span className="text-[var(--text-secondary)]">• Comodato: {formatMoney(link.repassAmount)}</span>
                  {supplierPart && supplierPart.shareAmount > 0 && (
                    <span className="text-[var(--status-active-text)] font-semibold">
                      | Licença: {formatMoney(supplierPart.shareAmount)}
                    </span>
                  )}
                </span>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
