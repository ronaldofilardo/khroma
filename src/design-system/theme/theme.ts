/** Preferência de tema guardada em cookie (lida no servidor e no script de init). */
export const THEME_COOKIE = 'khroma-theme';

/** 'system' = segue o sistema operacional quando não há escolha explícita. */
export type ThemePreference = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export function parseThemePreference(value: string | undefined | null): ThemePreference {
  return value === 'light' || value === 'dark' ? value : 'system';
}
