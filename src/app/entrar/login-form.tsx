'use client';

import { useActionState } from 'react';
import { Label } from '@/design-system/typography/label';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { PasswordField } from '@/design-system/primitives/password-field';
import { INPUT_CLASS } from '@/design-system/tokens/input';
import { loginAction } from '@/app/entrar/actions';
import { initialFormState } from '@/lib/form-state';

/**
 * Formulário de login com feedback inline (F6).
 * Falha exibe "Credenciais inválidas."; o e-mail é preservado, a senha não.
 */
export function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, initialFormState);

  return (
    <form action={formAction} className="flex flex-col gap-[var(--space-4)]">
      <div className="flex flex-col gap-[var(--space-1)]">
        <Label htmlFor="email">E-mail</Label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          aria-required="true"
          defaultValue={state.values?.['email']}
          className={INPUT_CLASS}
        />
      </div>

      <div className="flex flex-col gap-[var(--space-1)]">
        <Label htmlFor="password">Senha</Label>
        <PasswordField
          id="password"
          name="password"
          autoComplete="current-password"
          required
          minLength={8}
          aria-required="true"
          className={INPUT_CLASS}
        />
      </div>

      <FormFeedback ok={state.ok} message={state.message} />

      <Button type="submit" disabled={pending} aria-busy={pending}>
        {pending ? 'Entrando…' : 'Entrar'}
      </Button>
    </form>
  );
}
