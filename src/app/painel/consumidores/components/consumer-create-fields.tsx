'use client';

import { useRef } from 'react';
import { Label } from '@/design-system/typography/label';
import { useCnpjLookup } from '@/app/painel/hooks/use-cnpj-lookup';
import { FieldError } from '@/design-system/primitives/form-feedback';
import type { FormState } from '@/lib/form-state';
import { INPUT_CLASS } from '@/design-system/tokens/input';

export const KIND_OPTIONS = [
  { value: 'CONDOMINIO', label: 'Condomínio' },
  { value: 'EMPRESA', label: 'Empresa' },
  { value: 'INDUSTRIA', label: 'Indústria' },
  { value: 'RESIDENCIA', label: 'Residência' },
] as const;

export const DUE_DAY_OPTIONS = Array.from({ length: 31 }, (_, index) => ({
  value: String(index + 1),
  label: `Dia ${index + 1}`,
}));

export function formatCpfCnpj(rawValue: string): string {
  const digits = rawValue.replace(/\D/g, '').slice(0, 14);
  if (digits.length <= 11) {
    return digits
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
  }
  return digits
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d)/, '$1-$2');
}

function getPersonBadge(digitsLen: number): string | null {
  if (digitsLen > 11) return '🏢 Pessoa Jurídica (CNPJ)';
  if (digitsLen === 11) return '🧑 Pessoa Física (CPF)';
  return null;
}

/** Nome, CPF/CNPJ inteligente e tipo de atendimento do novo consumidor. */
export function ConsumerIdentityFields({
  state,
  documentValue,
  onDocumentChange,
}: {
  readonly state: FormState;
  readonly documentValue: string;
  readonly onDocumentChange: (formatted: string) => void;
}) {
  const values = state.values;
  const nameInputRef = useRef<HTMLInputElement>(null);
  const { loading: cnpjLoading, lookup } = useCnpjLookup();
  const digitsLen = documentValue.replace(/\D/g, '').length;
  const personBadge = getPersonBadge(digitsLen);

  const handleDocumentChange = async (rawValue: string) => {
    const formatted = formatCpfCnpj(rawValue);
    onDocumentChange(formatted);
    if (formatted.replace(/\D/g, '').length !== 14) return;
    const result = await lookup(formatted);
    if (result && nameInputRef.current && !nameInputRef.current.value.trim()) {
      nameInputRef.current.value = result.legalName || result.tradeName;
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div>
        <Label htmlFor="conta-document">CPF ou CNPJ</Label>
        <input
          id="conta-document"
          name="document"
          required
          maxLength={18}
          value={documentValue}
          onChange={(event) => void handleDocumentChange(event.target.value)}
          placeholder="000.000.000-00 ou CNPJ"
          className={`${INPUT_CLASS} font-mono`}
        />
        {cnpjLoading && <span className="mt-1 block text-[11px] text-[var(--text-muted)]">Consultando CNPJ...</span>}
        {cnpjLoading && <span className="mt-1 block text-[11px] text-[var(--text-muted)]">Consultando CNPJ...</span>}
        {personBadge && (
          <span className="mt-1 inline-block text-[10px] font-semibold text-indigo-300">
            {personBadge}
          </span>
        )}
        <FieldError message={state.fieldErrors?.['document']?.[0]} />
      </div>

      <div>
        <Label htmlFor="conta-name">Nome do Cliente / Razão Social</Label>
        <input
          ref={nameInputRef}
          id="conta-name"
          name="name"
          required
          placeholder="Ex: Condomínio Vista Verde"
          defaultValue={values?.['name']}
          className={INPUT_CLASS}
        />
        <FieldError message={state.fieldErrors?.['name']?.[0]} />
      </div>

      <div>
        <Label htmlFor="conta-kind">Tipo de Atendimento</Label>
        <select
          id="conta-kind"
          name="kind"
          required
          key={`kind:${values?.['kind'] ?? ''}`}
          defaultValue={values?.['kind'] ?? 'CONDOMINIO'}
          className={INPUT_CLASS}
        >
          {KIND_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <FieldError message={state.fieldErrors?.['kind']?.[0]} />
      </div>
    </div>
  );
}

/** Dia de vencimento escolhido pelo integrador (D-25). */
export function ConsumerDueDayField({ state }: { readonly state: FormState }) {
  const values = state.values;

  return (
    <div>
      <Label htmlFor="conta-dueDay">Dia de Vencimento da Mensalidade</Label>
      <select
        id="conta-dueDay"
        name="dueDay"
        required
        key={`dueDay:${values?.['dueDay'] ?? ''}`}
        defaultValue={values?.['dueDay'] ?? '10'}
        className={INPUT_CLASS}
      >
        {DUE_DAY_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label} de cada mês
          </option>
        ))}
      </select>
      <FieldError message={state.fieldErrors?.['dueDay']?.[0]} />
    </div>
  );
}
