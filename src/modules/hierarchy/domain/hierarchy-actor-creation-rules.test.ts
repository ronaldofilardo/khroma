import { describe, expect, it } from 'vitest';
import { canCreateActor } from './hierarchy-actor-rules';

describe('canCreateActor', () => {
  it('SUPORTE pode criar qualquer nível da hierarquia', () => {
    expect(canCreateActor('SUPORTE', 'GESTOR')).toBe(true);
    expect(canCreateActor('SUPORTE', 'COORDENADOR')).toBe(true);
    expect(canCreateActor('SUPORTE', 'INTEGRADOR')).toBe(true);
    expect(canCreateActor('SUPORTE', 'FUNCIONARIO')).toBe(true);
  });

  it('GESTOR só pode criar COORDENADOR e INTEGRADOR', () => {
    expect(canCreateActor('GESTOR', 'GESTOR')).toBe(false);
    expect(canCreateActor('GESTOR', 'COORDENADOR')).toBe(true);
    expect(canCreateActor('GESTOR', 'INTEGRADOR')).toBe(true);
    expect(canCreateActor('GESTOR', 'FUNCIONARIO')).toBe(false);
  });

  it('COORDENADOR não pode criar novos atores', () => {
    expect(canCreateActor('COORDENADOR', 'GESTOR')).toBe(false);
    expect(canCreateActor('COORDENADOR', 'COORDENADOR')).toBe(false);
    expect(canCreateActor('COORDENADOR', 'INTEGRADOR')).toBe(false);
    expect(canCreateActor('COORDENADOR', 'FUNCIONARIO')).toBe(false);
  });

  it('INTEGRADOR só pode criar FUNCIONARIO', () => {
    expect(canCreateActor('INTEGRADOR', 'GESTOR')).toBe(false);
    expect(canCreateActor('INTEGRADOR', 'COORDENADOR')).toBe(false);
    expect(canCreateActor('INTEGRADOR', 'INTEGRADOR')).toBe(false);
    expect(canCreateActor('INTEGRADOR', 'FUNCIONARIO')).toBe(true);
  });
});
