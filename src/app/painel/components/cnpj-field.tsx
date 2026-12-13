'use client';

import { Label } from '@/design-system/typography/label';
import { FieldError } from '@/design-system/primitives/form-feedback';
import { INPUT_CLASS } from '@/design-system/tokens/input';
import { formatCnpj } from '@/lib/cnpj';
import type { CnpjLookupResult } from '@/lib/lookup/cnpj-service';
import { useCnpjLookup } from '@/app/painel/hooks/use-cnpj-lookup';

type CnpjFieldProps = {
  readonly id: string;
  readonly name: string;
  readonly defaultValue?: string;
  readonly error?: string;
  readonly onLookupSuccess?: (data: CnpjLookupResult) => void;
};

/** Campo CNPJ com máscara progressiva, lookup automático e validação no servidor (C-01, C-02). */
export function CnpjField({ id, name, defaultValue, error, onLookupSuccess }: CnpjFieldProps) {
  const { loading, error: lookupError, lookup } = useCnpjLookup();

  return (
    <div>
      <Label htmlFor={id}>CNPJ da Empresa (obrigatório)</Label>
      <input
        id={id}
        name={name}
        required
        inputMode="numeric"
        autoComplete="off"
        placeholder="00.000.000/0000-00"
        defaultValue={defaultValue}
        aria-invalid={error !== undefined}
        onChange={async (event) => {
          const formatted = formatCnpj(event.currentTarget.value);
          event.currentTarget.value = formatted;
          if (!onLookupSuccess) return;
          const result = await lookup(formatted);
          if (result) onLookupSuccess(result);
        }}
        className={`${INPUT_CLASS} font-mono`}
      />
      {loading && <span className="mt-1 block text-[11px] text-[var(--text-muted)]">Consultando CNPJ...</span>}
      {!loading && lookupError && <span className="mt-1 block text-[11px] text-[var(--status-pending-text)]">{lookupError}</span>}
      <FieldError message={error} />
    </div>
  );
}
