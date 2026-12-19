'use client';

import { useState } from 'react';
import { Label } from '@/design-system/typography/label';
import { FieldError } from '@/design-system/primitives/form-feedback';
import { INPUT_CLASS } from '@/design-system/tokens/input';
import { InlineProductFinancialFields } from './inline-product-financial-fields';
import { InlineProductHardwareFields } from './inline-product-hardware-fields';

export function InlineProductCreateFields({
  values,
  fieldErrors,
}: {
  readonly values?: Readonly<Record<string, string>>;
  readonly fieldErrors?: Readonly<Record<string, readonly string[]>>;
}) {
  const [price, setPrice] = useState<number>(0);
  const [supplierComodato, setSupplierComodato] = useState<number>(0);
  const [supplierRepass, setSupplierRepass] = useState<number>(0);
  const [gestorRepass, setGestorRepass] = useState<number>(0);
  const [suporteRepass, setSuporteRepass] = useState<number>(0);

  const totalDeducoes = supplierComodato + supplierRepass + gestorRepass + suporteRepass;
  const margemKhroma = price - totalDeducoes;

  return (
    <div className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-inset)] p-3.5 flex flex-col gap-3.5 text-xs">
      <input type="hidden" name="createNewProduct" value="true" />
      <div className="border-b border-[var(--border-subtle)] pb-2">
        <span className="block text-xs font-semibold text-[var(--text-primary)]">
          Adiantar & Cadastrar Novo Produto/Serviço no Catálogo
        </span>
        <span className="text-[11px] text-[var(--text-secondary)]">
          Crie o produto e vincule-o imediatamente a esta concessionária, definindo custos de comodato, preço e repasses.
        </span>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="inline-prod-code">Código do Produto / Serviço</Label>
          <input
            id="inline-prod-code"
            name="productCode"
            required
            placeholder="Ex: TOTEM-02"
            defaultValue={values?.['productCode']}
            className={`${INPUT_CLASS} font-mono`}
          />
          <FieldError message={fieldErrors?.['productCode']?.[0]} />
        </div>
        <div>
          <Label htmlFor="inline-prod-name">Nome Comercial</Label>
          <input
            id="inline-prod-name"
            name="productName"
            required
            placeholder="Ex: Totem Khroma Solar"
            defaultValue={values?.['productName']}
            className={INPUT_CLASS}
          />
          <FieldError message={fieldErrors?.['productName']?.[0]} />
        </div>
      </div>
      <div>
        <Label htmlFor="inline-prod-desc">Descrição Técnica / Comercial</Label>
        <textarea
          id="inline-prod-desc"
          name="productDescription"
          rows={2}
          placeholder="Descrição do equipamento físico ou serviço fornecido"
          defaultValue={values?.['productDescription']}
          className={INPUT_CLASS}
        />
      </div>
      <InlineProductHardwareFields values={values} />
      <InlineProductFinancialFields
        price={price}
        setPrice={setPrice}
        setSupplierComodato={setSupplierComodato}
        setSupplierRepass={setSupplierRepass}
        setGestorRepass={setGestorRepass}
        setSuporteRepass={setSuporteRepass}
        margemKhroma={margemKhroma}
        totalDeducoes={totalDeducoes}
      />
    </div>
  );
}
