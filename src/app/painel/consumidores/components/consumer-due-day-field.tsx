'use client';

import { Label } from '@/design-system/typography/label';
import { FieldError } from '@/design-system/primitives/form-feedback';
import type { FormState } from '@/lib/form-state';
import { INPUT_CLASS } from '@/design-system/tokens/input';

export const DUE_DAY_OPTIONS = Array.from({ length: 31 }, (_, index) => ({
  value: String(index + 1),
  label: `Dia ${index + 1}`,
}));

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
