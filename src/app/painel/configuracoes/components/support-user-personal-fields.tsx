'use client';

import { useEffect, useState } from 'react';
import { FieldError } from '@/design-system/primitives/form-feedback';
import { INPUT_CLASS } from '@/design-system/tokens/input';
import { Label } from '@/design-system/typography/label';
import { formatCpf } from '@/lib/cpf';
import type { FieldErrors } from '@/lib/form-state';

export function SupportUserPersonalFields({
  values,
  fieldErrors,
}: {
  readonly values?: Readonly<Record<string, string>>;
  readonly fieldErrors?: FieldErrors;
}) {
  const [document, setDocument] = useState(formatCpf(values?.['document'] ?? ''));
  useEffect(() => setDocument(formatCpf(values?.['document'] ?? '')), [values]);

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <Label htmlFor="support-user-name">Nome completo</Label>
        <input id="support-user-name" name="fullName" required minLength={2} maxLength={160}
          autoComplete="name" defaultValue={values?.['fullName']} className={INPUT_CLASS} />
        <FieldError message={fieldErrors?.['fullName']?.[0]} />
      </div>
      <div>
        <Label htmlFor="support-user-email">E-mail de acesso</Label>
        <input id="support-user-email" name="email" type="email" required maxLength={254}
          autoComplete="email" defaultValue={values?.['email']} className={INPUT_CLASS} />
        <FieldError message={fieldErrors?.['email']?.[0]} />
      </div>
      <div>
        <Label htmlFor="support-user-document">CPF</Label>
        <input id="support-user-document" name="document" type="text" inputMode="numeric"
          autoComplete="off" required maxLength={14} value={document}
          onChange={(event) => setDocument(formatCpf(event.currentTarget.value))}
          placeholder="000.000.000-00" className={INPUT_CLASS} />
        <FieldError message={fieldErrors?.['document']?.[0]} />
      </div>
    </div>
  );
}
