'use server';

import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { ValidationError } from '@/server/errors';
import { SESSION_COOKIE_NAME } from '@/server/session-token';
import { loginWithPassword, readClientIp } from '@/modules/auth/server/login-action';
import { loginInputSchema } from '@/modules/auth/types';
import { failureFormState, type FormState } from '@/lib/form-state';

/**
 * Server Action de login (R-07, R-41) com feedback inline (F6).
 * Mesmo caso de uso da rota HTTP; o erro volta como texto amigável.
 * Identidade vem do cookie emitido no servidor, nunca do formulário (R-39).
 * `redirect` fica fora do try/catch: ele sinaliza navegação, não é falha.
 */
export async function loginAction(_prevState: FormState, formData: FormData): Promise<FormState> {
  let login: Awaited<ReturnType<typeof loginWithPassword>>;
  try {
    const parsed = loginInputSchema.safeParse({
      email: formData.get('email'),
      password: formData.get('password'),
    });

    if (!parsed.success) {
      throw new ValidationError('Dados de login inválidos.', parsed.error.flatten().fieldErrors);
    }

    const clientIp = await readClientIp();
    const requestHeaders = await headers();
    login = await loginWithPassword(
      parsed.data,
      clientIp,
      requestHeaders.get('user-agent')?.slice(0, 512) ?? null,
    );
  } catch (error) {
    // Preserva apenas o e-mail; a senha nunca volta à tela após falha.
    return { ...failureFormState(error), values: { email: String(formData.get('email') ?? '') } };
  }

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, login.token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: login.maxAgeSeconds,
  });

  redirect('/painel');
}
