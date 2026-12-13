'use client';

import { Label } from '@/design-system/typography/label';
import { FieldError } from '@/design-system/primitives/form-feedback';
import type { FormState } from '@/lib/form-state';
import { INPUT_CLASS } from '@/design-system/tokens/input';
import { formatCep } from '@/lib/cep';
import { useCepLookup } from '@/app/painel/hooks/use-cep-lookup';

function CepStatusFeedback({
  loading,
  error,
  data,
}: {
  readonly loading: boolean;
  readonly error: string | null;
  readonly data: { street: string; neighborhood: string; city: string; state: string } | null;
}) {
  if (loading) {
    return <span className="mt-1 block text-[11px] text-[var(--text-muted)]">Buscando CEP...</span>;
  }
  if (error) {
    return <span className="mt-1 block text-[11px] text-[var(--status-pending-text)]">{error}</span>;
  }
  if (!data) return null;
  const summary = [data.street, data.neighborhood, `${data.city}/${data.state}`].filter(Boolean).join(' — ');
  return <span className="mt-1 block text-[11px] text-[var(--status-active-text)]">{summary}</span>;
}

/** Campos de endereço (CEP com lookup ViaCEP/BrasilAPI + número) e contato do consumidor. */
export function ConsumerContactFields({ state }: { readonly state: FormState }) {
  const values = state.values;
  const { data: cepData, loading: cepLoading, error: cepError, lookup } = useCepLookup();

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <div>
        <Label htmlFor="conta-cep">CEP</Label>
        <input
          id="conta-cep"
          name="cep"
          inputMode="numeric"
          maxLength={9}
          placeholder="00000-000"
          defaultValue={values?.['cep']}
          onChange={(event) => {
            const formatted = formatCep(event.currentTarget.value);
            event.currentTarget.value = formatted;
            void lookup(formatted);
          }}
          className={`${INPUT_CLASS} font-mono`}
        />
        <CepStatusFeedback loading={cepLoading} error={cepError} data={cepData} />
        <FieldError message={state.fieldErrors?.['cep']?.[0]} />
      </div>

      <div>
        <Label htmlFor="conta-addressNumber">Número</Label>
        <input
          id="conta-addressNumber"
          name="addressNumber"
          maxLength={20}
          placeholder="Ex: 1200"
          defaultValue={values?.['addressNumber']}
          className={INPUT_CLASS}
        />
        <FieldError message={state.fieldErrors?.['addressNumber']?.[0]} />
      </div>

      <div>
        <Label htmlFor="conta-phone">Telefone</Label>
        <input
          id="conta-phone"
          name="phone"
          maxLength={20}
          placeholder="(11) 99999-9999"
          defaultValue={values?.['phone']}
          className={INPUT_CLASS}
        />
        <FieldError message={state.fieldErrors?.['phone']?.[0]} />
      </div>

      <div>
        <Label htmlFor="conta-email">E-mail</Label>
        <input
          id="conta-email"
          name="email"
          type="email"
          maxLength={160}
          placeholder="contato@cliente.com.br"
          defaultValue={values?.['email']}
          className={INPUT_CLASS}
        />
        <FieldError message={state.fieldErrors?.['email']?.[0]} />
      </div>
    </div>
  );
}
