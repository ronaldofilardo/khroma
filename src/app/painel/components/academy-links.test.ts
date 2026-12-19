import { describe, expect, it } from 'vitest';
import { getAcademyHrefForRole, getAcademyWelcomeStorageKey } from './academy-links';

describe('academy-links', () => {
  it('resolve o manual correto com retorno válido do painel', () => {
    expect(getAcademyHrefForRole('GESTOR', '/painel/extrato')).toBe(
      '/academy/gestor?from=%2Fpainel%2Fextrato',
    );
  });

  it('ignora origem externa ou fora do painel', () => {
    expect(getAcademyHrefForRole('GESTOR', '//evil.com')).toBe('/academy/gestor');
    expect(getAcademyHrefForRole('GESTOR', '/entrar')).toBe('/academy/gestor');
  });

  it('usa /academy como fallback para papel desconhecido', () => {
    expect(getAcademyHrefForRole('DESCONHECIDO')).toBe('/academy');
  });

  it('monta a chave de armazenamento por userId', () => {
    expect(getAcademyWelcomeStorageKey('usr-123')).toBe('khroma:academy-welcome:dismissed:usr-123');
  });
});
