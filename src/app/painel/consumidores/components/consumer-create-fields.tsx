'use client';

import { useRef } from 'react';
import { Label } from '@/design-system/typography/label';
import { useCnpjLookup } from '@/app/painel/hooks/use-cnpj-lookup';
import { FieldError } from '@/design-system/primitives/form-feedback';
import type { FormState } from '@/lib/form-state';
import { INPUT_CLASS } from '@/design-system/tokens/input';
import {
  formatCpfCnpj,
  getPersonBadge,
} from '@/app/painel/consumidores/components/consumer-document-format';

export const KIND_OPTIONS = [
  { value: 'CONDOMINIO', label: 'Condomínio' },
  { value: 'EMPRESA', label: 'Empresa' },
  { value: 'INDUSTRIA', label: 'Indústria' },
  { value: 'RESIDENCIA', label: 'Residência' },
] as const;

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
          <span className="mt-1 inline-block text-[10px] font-semibold text-[var(--status-info-text)]">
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
