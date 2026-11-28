'use client';

import { Label } from '@/design-system/typography/label';
import { FieldError } from '@/design-system/primitives/form-feedback';
import { PasswordField } from '@/design-system/primitives/password-field';
import { INPUT_CLASS } from '@/design-system/tokens/input';

export function ManagerUserFields({
  values,
  fieldErrors,
}: {
  readonly values?: Readonly<Record<string, string>>;
  readonly fieldErrors?: Record<string, readonly string[]>;
}) {
  return (
    <>
      <div>
        <Label htmlFor="mgr-fullname">Nome do Titular</Label>
        <input
          id="mgr-fullname"
          name="fullName"
          required
          placeholder="Ex: Carlos Silva"
          defaultValue={values?.['fullName']}
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <Label htmlFor="mgr-email">E-mail de Acesso</Label>
        <input
          id="mgr-email"
          name="email"
          type="email"
          required
          placeholder="carlos@gestor.com"
          defaultValue={values?.['email']}
          className={INPUT_CLASS}
        />
        <FieldError message={fieldErrors?.['email']?.[0]} />
      </div>

      <div>
        <Label htmlFor="mgr-password">Senha Inicial (mínimo de 8 caracteres)</Label>
        <PasswordField
          id="mgr-password"
          name="password"
          required
          minLength={8}
          autoComplete="new-password"
          defaultValue={values?.['password']}
          className={INPUT_CLASS}
        />
        <FieldError message={fieldErrors?.['password']?.[0]} />
      </div>
    </>
  );
}
