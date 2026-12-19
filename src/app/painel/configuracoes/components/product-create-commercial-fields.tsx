'use client';

import { Heading } from '@/design-system/typography/heading';
import { Label } from '@/design-system/typography/label';
import { getTodayIsoDate } from '@/lib/format';
import type { CompanyDto } from '@/app/painel/configuracoes/dto';
import { INPUT_CLASS } from '@/design-system/tokens/input';

export function CreateProductCommercialFields({
  companies,
  values,
  showComodato,
}: {
  readonly companies: readonly CompanyDto[];
  readonly values?: Readonly<Record<string, string>>;
  readonly showComodato: boolean;
}) {
  return (
    <div className="space-y-3 pt-2">
      <Heading as="h3" variant="h4" className="text-sm font-bold text-[var(--color-text-primary)] border-b pb-1">
        2. Preço de Licença, Fornecedor Fornecedor & Repasse Inicial (Opcional)
      </Heading>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="create-price-amount">Preço Mensal Licença (R$)</Label>
          <input id="create-price-amount" name="priceAmount" inputMode="decimal" placeholder="Ex: 100,00" defaultValue={values?.['priceAmount']} className={INPUT_CLASS} />
        </div>
        <div>
          <Label htmlFor="create-price-date">Vigência Preço a partir de</Label>
          <input id="create-price-date" name="priceValidFrom" type="date" defaultValue={values?.['priceValidFrom'] ?? getTodayIsoDate()} className={INPUT_CLASS} />
        </div>
        <div>
          <Label htmlFor="create-spe-company">Fornecedor / Fabricante (Fornecedor)</Label>
          <select id="create-spe-company" name="companyId" defaultValue={values?.['companyId'] ?? ''} className={INPUT_CLASS}>
            <option value="">Nenhumo Fornecedor inicial</option>
            {companies.map((company) => (
              <option key={company.id} value={company.id}>{company.name}{!company.active ? ' (Inativa)' : ''}</option>
            ))}
          </select>
        </div>
        {showComodato && (
          <div>
            <Label htmlFor="create-repass-amount">Repasse Fixo Comodato Fornecedor (R$)</Label>
            <input id="create-repass-amount" name="repassAmount" inputMode="decimal" placeholder="Ex: 50,00" defaultValue={values?.['repassAmount']} className={INPUT_CLASS} />
          </div>
        )}
        <div>
          <Label htmlFor="create-part-actor">Ator Participante Inicial</Label>
          <select id="create-part-actor" name="participationActor" defaultValue={values?.['participationActor'] ?? ''} className={INPUT_CLASS}>
            <option value="">Sem divisão inicial</option>
            <option value="FORNECEDOR">Fornecedor (fornecedor / fabricante)</option>
            <option value="SUPORTE">SUPORTE (Khroma)</option>
            <option value="GESTOR">Gestor</option>
          </select>
        </div>
        <div>
          <Label htmlFor="create-share-amount">Repasse Fixo Participante (R$)</Label>
          <input id="create-share-amount" name="shareAmount" inputMode="decimal" placeholder="Ex: 25,00" defaultValue={values?.['shareAmount']} className={INPUT_CLASS} />
        </div>
      </div>
    </div>
  );
}
