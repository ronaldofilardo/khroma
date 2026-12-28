import { describe, it, expect } from 'vitest';
import { formatRoleBadge, PainelHeader } from './painel-header';

describe('PainelHeader', () => {
  it('formata os rótulos de perfil de operador corretamente', () => {
    expect(formatRoleBadge('SUPORTE')).toBe('Suporte Global');
    expect(formatRoleBadge('GESTOR')).toBe('Gestor Regional');
    expect(formatRoleBadge('INTEGRADOR')).toBe('Integrador');
  });

  it('exporta o componente PainelHeader como função', () => {
    expect(typeof PainelHeader).toBe('function');
  });
});
