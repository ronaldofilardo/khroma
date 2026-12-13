'use client';

import { Label } from '@/design-system/typography/label';
import type { CompanyDto, ProductDto } from '@/app/painel/configuracoes/dto';
import { INPUT_CLASS } from '@/design-system/tokens/input';

type EditIdentityProps = {
  readonly product: ProductDto;
  readonly isHardware: boolean;
  readonly onHardwareChange: (checked: boolean) => void;
  readonly companies?: readonly CompanyDto[];
  readonly currentCompanyId?: string | null;
};

export function ProductEditIdentityFields({
  product,
  isHardware,
  onHardwareChange,
  companies = [],
  currentCompanyId,
}: EditIdentityProps) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-3.5 text-xs">
      <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-2">
        <span className="font-bold text-[var(--color-text-primary)] uppercase tracking-wider text-[11px]">
          1. Identificação & Classificação
        </span>
        <span className="rounded bg-[var(--status-info-surface)] px-2 py-0.5 font-mono font-bold text-[var(--status-info-text)] text-xs">
          {product.code}
        </span>
      </div>

      <div>
        <Label htmlFor="edit-name">Nome Comercial</Label>
        <input id="edit-name" name="name" required defaultValue={product.name} className={INPUT_CLASS} />
      </div>

      <div>
        <Label htmlFor="edit-desc">Descrição Técnica / Comercial</Label>
        <textarea id="edit-desc" name="description" rows={2} defaultValue={product.description ?? ''} className={INPUT_CLASS} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-[var(--color-border-subtle)]">
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            name="isHardware"
            value="true"
            checked={isHardware}
            onChange={(event) => onHardwareChange(event.target.checked)}
            className="h-4 w-4 rounded border-[var(--color-border-strong)] text-[var(--color-primary)] focus:ring-[var(--color-primary)]"
          />
          <span className="text-sm font-semibold text-[var(--color-text-primary)]">Equipamento Físico (Hardware Khroma)</span>
        </label>

        {isHardware && companies.length > 0 && (
          <div className="flex items-center gap-2">
            <Label htmlFor="edit-company" className="text-xs font-semibold text-[var(--color-text-muted)] whitespace-nowrap">
              Fornecedor / Fabricante (SPE):
            </Label>
            <select
              id="edit-company"
              name="companyId"
              defaultValue={currentCompanyId ?? ''}
              className="rounded border border-[var(--border-default)] bg-[var(--surface-inset)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] focus:border-[var(--status-info-border)] focus:outline-none cursor-pointer"
            >
              <option value="" className="bg-[var(--surface-card)] text-[var(--text-primary)]">Selecione o fabricante...</option>
              {companies.map((company) => (
                <option key={company.id} value={company.id} className="bg-[var(--surface-card)] text-[var(--text-primary)]">{company.name}</option>
              ))}
            </select>
          </div>
        )}

        <label className="flex items-center gap-1.5 cursor-pointer ml-auto select-none">
          <input
            type="checkbox"
            name="active"
            value="true"
            defaultChecked={product.active}
            className="rounded border-[var(--color-border-strong)] text-[var(--status-active-text)] focus:ring-[var(--status-active-text)]"
          />
          <span className="text-xs font-bold text-[var(--color-text-primary)]">Ativo no Catálogo</span>
        </label>
      </div>
    </div>
  );
}
