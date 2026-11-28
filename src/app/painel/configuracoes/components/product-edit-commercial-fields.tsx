'use client';

import { Label } from '@/design-system/typography/label';
import { formatMoney } from '@/lib/format';
import type { CompanyDto, LinkDto, PriceDto } from '@/app/painel/configuracoes/dto';

export function ProductEditCommercialFields({
  companies,
  currentPrice,
  currentLink,
  priceValue,
  onPriceChange,
  speRepassValue,
  onSpeRepassChange,
}: {
  readonly companies: readonly CompanyDto[];
  readonly currentPrice?: PriceDto;
  readonly currentLink?: LinkDto;
  readonly priceValue: number;
  readonly onPriceChange: (val: number) => void;
  readonly speRepassValue: number;
  readonly onSpeRepassChange: (val: number) => void;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-[var(--border-default)] bg-[var(--surface-inset)] p-3.5 text-xs">
      <span className="font-bold text-[var(--text-primary)] uppercase tracking-wider text-[11px] border-b border-[var(--border-subtle)] pb-2">
        2. Preço de Licença & Concessionária (SPE)
      </span>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="edit-price">Preço Mensal da Licença (R$)</Label>
          <div className="flex items-center gap-1 mt-1">
            <span className="font-bold text-[var(--text-secondary)]">R$</span>
            <input
              id="edit-price"
              name="priceAmount"
              required
              inputMode="decimal"
              value={priceValue > 0 ? priceValue : ''}
              onChange={(event) => onPriceChange(Number(event.target.value.replace(',', '.')) || 0)}
              placeholder="99,00"
              className="w-full rounded border border-[var(--border-default)] bg-[var(--surface-canvas)] px-2 py-1 text-xs font-bold text-[var(--text-primary)]"
            />
          </div>
          {currentPrice && (
            <span className="text-[10px] text-[var(--text-muted)] mt-0.5 block">
              Vigente: {formatMoney(currentPrice.amount)}/mês
            </span>
          )}
        </div>

        <div>
          <Label htmlFor="edit-company">Fornecedor / SPE Responsável</Label>
          <select
            id="edit-company"
            name="companyId"
            defaultValue={currentLink?.companyId ?? ''}
            className="w-full rounded border border-[var(--border-default)] bg-[var(--surface-canvas)] px-2 py-1 text-xs mt-1 text-[var(--text-primary)]"
          >
            <option value="">Nenhuma SPE vinculada</option>
            {companies.map((company) => (
              <option key={company.id} value={company.id}>
                {company.name}{!company.active ? ' (Inativa)' : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <Label htmlFor="edit-spe-repass">Custo de Comodato SPE (Hardware R$)</Label>
        <div className="flex items-center gap-1 mt-1">
          <span className="font-bold text-[var(--text-secondary)]">R$</span>
          <input
            id="edit-spe-repass"
            name="repassAmount"
            inputMode="decimal"
            value={speRepassValue > 0 ? speRepassValue : ''}
            onChange={(event) => onSpeRepassChange(Number(event.target.value.replace(',', '.')) || 0)}
            placeholder="0,00"
            className="w-28 rounded border border-[var(--border-default)] bg-[var(--surface-canvas)] px-2 py-1 text-xs font-semibold text-[var(--text-primary)]"
          />
          <span className="text-[10px] text-[var(--text-muted)] ml-1.5">
            (Pago à SPE pelo comodato físico do hardware)
          </span>
        </div>
      </div>
    </div>
  );
}
