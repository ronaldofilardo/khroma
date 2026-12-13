import { describe, expect, it } from 'vitest';
import { THEME_COOKIE, parseThemePreference } from './theme';
import { THEME_INIT_SCRIPT } from './theme-init-script';

describe('theme (preferência de tema)', () => {
  it('aceita light e dark como escolha explícita', () => {
    expect(parseThemePreference('light')).toBe('light');
    expect(parseThemePreference('dark')).toBe('dark');
  });

  it('cai para system quando o valor está ausente ou é inválido', () => {
    expect(parseThemePreference(undefined)).toBe('system');
    expect(parseThemePreference(null)).toBe('system');
    expect(parseThemePreference('blue')).toBe('system');
    expect(parseThemePreference('')).toBe('system');
  });

  it('mantém o script de init sincronizado com o nome do cookie', () => {
    expect(THEME_COOKIE).toBe('khroma-theme');
    expect(THEME_INIT_SCRIPT).toContain(`${THEME_COOKIE}=`);
  });

  it('o script de init define data-theme no html', () => {
    expect(THEME_INIT_SCRIPT).toContain("setAttribute('data-theme'");
  });

  it('resolve preferência válida para SSR sem perder o fallback para system', () => {
    expect(parseThemePreference('dark')).toBe('dark');
    expect(parseThemePreference('system')).toBe('system');
  });
});
