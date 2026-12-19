'use client';

import { Heading } from '@/design-system/typography/heading';
import { Label } from '@/design-system/typography/label';
import { FieldError } from '@/design-system/primitives/form-feedback';
import { INPUT_CLASS } from '@/design-system/tokens/input';
import type { CompanyDto } from '@/app/painel/configuracoes/dto';

type CreateIdentityProps = {
  readonly values?: Readonly<Record<string, string>>;
  readonly fieldErrors?: Readonly<Record<string, readonly string[]>>;
  readonly isHardware: boolean;
  readonly onHardwareChange: (checked: boolean) => void;
  readonly companies?: readonly CompanyDto[];
};

export function CreateProductIdentityFields({
  values,
  fieldErrors,
  isHardware,
  onHardwareChange,
  companies = [],
}: CreateIdentityProps) {
  return (
    <div className="space-y-3">
      <Heading as="h3" variant="h4" className="text-sm font-bold text-[var(--color-text-primary)] border-b border-[var(--color-border-subtle)] pb-1">
        1. Identificação & Classificação
      </Heading>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="create-prod-code">Código do Produto / Serviço</Label>
          <input id="create-prod-code" name="code" required placeholder="Ex: KME-0202" defaultValue={values?.['code']} className={INPUT_CLASS} />
          <FieldError message={fieldErrors?.['code']?.[0]} />
        </div>
        <div>
          <Label htmlFor="create-prod-name">Nome Comercial</Label>
          <input id="create-prod-name" name="name" required placeholder="Ex: Totem Piso 2,5 MT" defaultValue={values?.['name']} className={INPUT_CLASS} />
          <FieldError message={fieldErrors?.['name']?.[0]} />
        </div>
      </div>
      <div>
        <Label htmlFor="create-prod-desc">Descrição Técnica / Comercial</Label>
        <textarea id="create-prod-desc" name="description" rows={2} placeholder="O que contempla este equipamento ou serviço da plataforma" defaultValue={values?.['description']} className={INPUT_CLASS} />
        <FieldError message={fieldErrors?.['description']?.[0]} />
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
            <Label htmlFor="create-company" className="text-xs font-semibold text-[var(--color-text-muted)] whitespace-nowrap">
              Fornecedor / Fabricante (Fornecedor):
            </Label>
            <select
              id="create-company"
              name="companyId"
              defaultValue={values?.['companyId'] ?? ''}
              className="rounded border border-[var(--border-default)] bg-[var(--surface-inset)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] focus:border-[var(--status-info-border)] focus:outline-none cursor-pointer"
            >
              <option value="" className="bg-[var(--surface-card)] text-[var(--text-primary)]">Selecione o fabricante...</option>
              {companies.map((company) => (
                <option key={company.id} value={company.id} className="bg-[var(--surface-card)] text-[var(--text-primary)]">{company.name}</option>
              ))}
            </select>
          </div>
        )}
      </div>
    </div>
  );
}
