'use client';

import { useRef } from 'react';
import { Label } from '@/design-system/typography/label';
import { FieldError } from '@/design-system/primitives/form-feedback';
import type { FormState } from '@/lib/form-state';
import { INPUT_CLASS } from '@/design-system/tokens/input';
import { formatCpfCnpj } from '@/app/painel/consumidores/components/consumer-document-format';
import { useCnpjLookup } from '@/app/painel/hooks/use-cnpj-lookup';
import type { LeadItem } from './lead-types';

export function LeadConvertFields({
  lead,
  state,
}: {
  readonly lead: LeadItem;
  readonly state: FormState;
}) {
  const nameInputRef = useRef<HTMLInputElement>(null);
  const { loading: cnpjLoading, lookup } = useCnpjLookup();

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="conv-name">Nome do Cliente / Razão Social</Label>
          <input
            ref={nameInputRef}
            id="conv-name"
            name="name"
            required
            defaultValue={lead.name}
            className={INPUT_CLASS}
          />
          <FieldError message={state.fieldErrors?.['name']?.[0]} />
        </div>

        <div>
          <Label htmlFor="conv-document">CPF ou CNPJ do Cliente</Label>
          <input
            id="conv-document"
            name="document"
            required
            maxLength={18}
            inputMode="numeric"
            onChange={async (event) => {
              const formatted = formatCpfCnpj(event.currentTarget.value);
              event.currentTarget.value = formatted;
              if (formatted.replace(/\D/g, '').length === 14) {
                const result = await lookup(formatted);
                if (result && nameInputRef.current && !nameInputRef.current.value.trim()) {
                  nameInputRef.current.value = result.legalName || result.tradeName;
                }
              }
            }}
            placeholder="000.000.000-00 ou 00.000.000/0001-00"
            className={`${INPUT_CLASS} font-mono`}
          />
          {cnpjLoading && <span className="mt-1 block text-[11px] text-[var(--text-muted)]">Consultando CNPJ...</span>}
          <FieldError message={state.fieldErrors?.['document']?.[0]} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="conv-kind">Tipo de Atendimento</Label>
          <select
            id="conv-kind"
            name="kind"
            required
            defaultValue="CONDOMINIO"
            className={INPUT_CLASS}
          >
            <option value="CONDOMINIO">Condomínio</option>
            <option value="EMPRESA">Empresa</option>
            <option value="INDUSTRIA">Indústria</option>
            <option value="RESIDENCIA">Residência</option>
          </select>
          <FieldError message={state.fieldErrors?.['kind']?.[0]} />
        </div>

        <div>
          <Label htmlFor="conv-dueDay">Dia de Vencimento da Mensalidade</Label>
          <select
            id="conv-dueDay"
            name="dueDay"
            required
            defaultValue="10"
            className={INPUT_CLASS}
          >
            {Array.from({ length: 31 }, (_, dayNumber) => dayNumber + 1).map((day) => (
              <option key={day} value={day}>
                Dia {day} de cada mês
              </option>
            ))}
          </select>
          <FieldError message={state.fieldErrors?.['dueDay']?.[0]} />
        </div>
      </div>
    </>
  );
}
