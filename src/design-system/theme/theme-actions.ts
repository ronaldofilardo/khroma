'use server';

import { cookies } from 'next/headers';
import { THEME_COOKIE, parseThemePreference, type ThemePreference } from './theme';

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/** Persiste a preferência de tema. Não é segredo: o cookie só guarda 'light' | 'dark' | 'system'. */
export async function setThemePreferenceAction(value: ThemePreference): Promise<void> {
  const preference = parseThemePreference(value);
  const store = await cookies();
  store.set(THEME_COOKIE, preference, {
    path: '/',
    maxAge: ONE_YEAR_SECONDS,
    sameSite: 'lax',
    httpOnly: false,
    secure: process.env.NODE_ENV === 'production',
  });
}
