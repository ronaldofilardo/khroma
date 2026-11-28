import { describe, it, expect } from 'vitest';
import { formatRoleBadge, PainelHeader } from './painel-header';

describe('PainelHeader', () => {
  it('formata os rótulos de perfil de operador corretamente', () => {
    expect(formatRoleBadge('SUPORTE')).toBe('SUPORTE GLOBAL');
    expect(formatRoleBadge('GESTOR')).toBe('GESTOR REGIONAL');
    expect(formatRoleBadge('INTEGRADOR')).toBe('INTEGRADOR');
  });

  it('exporta o componente PainelHeader como função', () => {
    expect(typeof PainelHeader).toBe('function');
  });
});
