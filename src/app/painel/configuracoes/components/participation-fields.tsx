'use client';

import { Label } from '@/design-system/typography/label';
import { FieldError } from '@/design-system/primitives/form-feedback';
import { getTodayIsoDate } from '@/lib/format';
import { INPUT_CLASS } from '@/design-system/tokens/input';

export const ACTOR_LABEL: Readonly<Record<string, string>> = {
  SUPORTE: 'SUPORTE (KHROMA)',
  FORNECEDOR: 'Fornecedor (empresa responsável)',
  GESTOR: 'Gestor',
};

export function ParticipationActorSelect({
  values,
  fieldErrors,
}: {
  readonly values?: Readonly<Record<string, string>>;
  readonly fieldErrors?: Readonly<Record<string, readonly string[]>>;
}) {
  return (
    <>
      <div>
        <Label htmlFor="part-actor">Ator Participante</Label>
        <select
          id="part-actor"
          name="actor"
          required
          key={`actor:${values?.['actor'] ?? ''}`}
          defaultValue={values?.['actor'] ?? 'FORNECEDOR'}
          className={INPUT_CLASS}
        >
          <option value="FORNECEDOR">Fornecedor (empresa responsável / fornecedor)</option>
          <option value="SUPORTE">SUPORTE (Khroma)</option>
          <option value="GESTOR">Gestor</option>
        </select>
        <FieldError message={fieldErrors?.['actor']?.[0]} />
      </div>

      <div>
        <Label htmlFor="part-role">Papel / Finalidade</Label>
        <input
          id="part-role"
          name="role"
          required
          placeholder="Ex: Fornecedor Totem, Admin CRM, Marketing"
          defaultValue={values?.['role']}
          className={INPUT_CLASS}
        />
        <FieldError message={fieldErrors?.['role']?.[0]} />
      </div>
    </>
  );
}

export function ParticipationAmountFields({
  values,
  fieldErrors,
}: {
  readonly values?: Readonly<Record<string, string>>;
  readonly fieldErrors?: Readonly<Record<string, readonly string[]>>;
}) {
  return (
    <>
      <div>
        <Label htmlFor="part-shareAmount">Repasse Fixo por Licença (R$)</Label>
        <input
          id="part-shareAmount"
          name="shareAmount"
          required
          inputMode="decimal"
          placeholder="Ex: 50,00"
          defaultValue={values?.['shareAmount']}
          className={INPUT_CLASS}
        />
        <FieldError message={fieldErrors?.['shareAmount']?.[0]} />
      </div>

      <div>
        <Label htmlFor="part-validFrom">Vigência a partir de</Label>
        <input
          id="part-validFrom"
          name="validFrom"
          type="date"
          required
          defaultValue={values?.['validFrom'] ?? getTodayIsoDate()}
          className={INPUT_CLASS}
        />
        <FieldError message={fieldErrors?.['validFrom']?.[0]} />
      </div>
    </>
  );
}
