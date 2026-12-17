'use client';

import { Label } from '@/design-system/typography/label';
import { FieldError } from '@/design-system/primitives/form-feedback';
import { PasswordField } from '@/design-system/primitives/password-field';
import { INPUT_CLASS } from '@/design-system/tokens/input';

export function IntegratorUserFields({
  values,
  fieldErrors,
}: {
  readonly values: Record<string, string>;
  readonly fieldErrors: Record<string, readonly string[]>;
}) {
  return (
    <>
      <div>
        <Label htmlFor="int-fullname">Nome do Titular / Responsável</Label>
        <input
          id="int-fullname"
          name="fullName"
          required
          placeholder="Ex: Roberto Ramos"
          defaultValue={values['fullName']}
          className={INPUT_CLASS}
        />
        <FieldError message={fieldErrors['fullName']?.[0]} />
      </div>

      <div>
        <Label htmlFor="int-email">E-mail de Acesso</Label>
        <input
          id="int-email"
          name="email"
          type="email"
          required
          placeholder="roberto@alfa.com"
          defaultValue={values['email']}
          className={INPUT_CLASS}
        />
        <FieldError message={fieldErrors['email']?.[0]} />
      </div>

      <div>
        <Label htmlFor="int-password">Senha Inicial (mínimo de 8 caracteres)</Label>
        <PasswordField
          id="int-password"
          name="password"
          required
          minLength={8}
          autoComplete="new-password"
          defaultValue={values['password']}
          className={INPUT_CLASS}
        />
        <FieldError message={fieldErrors['password']?.[0]} />
      </div>
    </>
  );
}
