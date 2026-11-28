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
                ? 'rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-xs font-semibold text-emerald-400'
                : 'rounded-full bg-gray-500/15 border border-gray-500/30 px-2.5 py-0.5 text-xs font-semibold text-gray-400'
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
          Editar SPE
        </Button>
      </div>

      <div className="font-mono text-xs text-[var(--text-secondary)]">
        CNPJ: {company.documentMasked ?? '***'}
      </div>

      {activeProducts.length > 0 && (
        <div className="border-t border-[var(--border-subtle)] pt-2.5 flex flex-col gap-1.5 text-xs">
          <span className="text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider">
            Produtos / Equipamentos Operados:
          </span>
          <div className="flex flex-wrap gap-2">
            {activeProducts.map((link) => {
              const spePart = participations.find(
                (rule) => rule.productId === link.productId && rule.actor === 'SPE' && rule.usable,
              );
              return (
                <span
                  key={link.id}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[var(--surface-subtle)] px-2.5 py-1 border border-[var(--border-default)] text-xs font-medium text-[var(--text-primary)] shadow-2xs"
                >
                  <strong className="text-indigo-400 font-mono font-bold">{link.productCode}</strong>
                  <span className="text-[var(--text-secondary)]">• Comodato: {formatMoney(link.repassAmount)}</span>
                  {spePart && spePart.shareAmount > 0 && (
                    <span className="text-emerald-400 font-semibold">
                      | Licença: {formatMoney(spePart.shareAmount)}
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
