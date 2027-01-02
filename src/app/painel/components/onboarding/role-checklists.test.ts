import { describe, expect, it } from 'vitest';
import { ROLE_CHECKLISTS, isOptionalOnboarding } from './role-checklists';

describe('onboarding por perfil', () => {
  it('trata SUPORTE como guia opcional', () => {
    expect(isOptionalOnboarding('SUPORTE')).toBe(true);
  });

  it.each(['GESTOR', 'COORDENADOR', 'INTEGRADOR', 'FUNCIONARIO'])(
    'mantém obrigatório o guia de %s',
    (role) => {
      expect(isOptionalOnboarding(role)).toBe(false);
    },
  );

  it.each(Object.entries(ROLE_CHECKLISTS))(
    'checklist de %s tem ao menos um passo com id único',
    (_role, steps) => {
      expect(steps.length).toBeGreaterThan(0);
      const ids = steps.map((step) => step.id);
      expect(new Set(ids).size).toBe(ids.length);
    },
  );

  it('checklist do COORDENADOR aponta apenas para rotas permitidas (somente leitura)', () => {
    const hrefs = ROLE_CHECKLISTS.COORDENADOR?.map((step) => step.actionHref) ?? [];
    expect(hrefs).toEqual(['/painel/meus-leads']);
  });
});
