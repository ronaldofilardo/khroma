'use client';

import { Label } from '@/design-system/typography/label';
import { FieldError } from '@/design-system/primitives/form-feedback';
import type { CompanyDto, ProductDto } from '@/app/painel/configuracoes/dto';
import { INPUT_CLASS } from '@/design-system/tokens/input';

export function LinkFormFields({
  products,
  companies,
  initialProductId,
  values,
  fieldErrors,
}: {
  readonly products: readonly ProductDto[];
  readonly companies: readonly CompanyDto[];
  readonly initialProductId: string;
  readonly values?: Readonly<Record<string, string>>;
  readonly fieldErrors?: Readonly<Record<string, readonly string[]>>;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <div>
        <Label htmlFor="link-product">Produto</Label>
        <select
          id="link-product"
          name="productId"
          required
          key={`productId:${initialProductId}`}
          defaultValue={initialProductId}
          className={INPUT_CLASS}
        >
          <option value="">Selecione…</option>
          {products.map((product) => (
            <option key={product.id} value={product.id}>
              {product.code} — {product.name}
            </option>
          ))}
        </select>
        <FieldError message={fieldErrors?.['productId']?.[0]} />
      </div>

      <div>
        <Label htmlFor="link-company">Empresa (Fornecedor)</Label>
        <select
          id="link-company"
          name="companyId"
          required
          key={`companyId:${values?.['companyId'] ?? ''}`}
          defaultValue={values?.['companyId']}
          className={INPUT_CLASS}
        >
          <option value="">Selecione…</option>
          {companies.map((company) => (
            <option key={company.id} value={company.id}>
              {company.name}
            </option>
          ))}
        </select>
        <FieldError message={fieldErrors?.['companyId']?.[0]} />
      </div>

      <div>
        <Label htmlFor="link-repassAmount">Repasse Comodato (R$)</Label>
        <input
          id="link-repassAmount"
          name="repassAmount"
          inputMode="decimal"
          placeholder="Ex: 50,00"
          defaultValue={values?.['repassAmount']}
          className={INPUT_CLASS}
        />
        <FieldError message={fieldErrors?.['repassAmount']?.[0]} />
      </div>

      <div>
        <Label htmlFor="link-validFrom">Vigência a partir de</Label>
        <input
          id="link-validFrom"
          name="validFrom"
          type="date"
          required
          defaultValue={values?.['validFrom']}
          className={INPUT_CLASS}
        />
        <FieldError message={fieldErrors?.['validFrom']?.[0]} />
      </div>
    </div>
  );
}
