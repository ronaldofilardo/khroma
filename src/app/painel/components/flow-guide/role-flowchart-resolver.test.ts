import { describe, expect, it } from 'vitest';
import { getFlowGuideStorageKey, resolvePanelFlowGuide } from './role-flowchart-resolver';

describe('resolvePanelFlowGuide', () => {
  it.each([
    ['GESTOR', '/academy/gestor'],
    ['INTEGRADOR', '/academy/integrador'],
    ['COORDENADOR', '/academy/coordenador'],
    ['FUNCIONARIO', '/academy/funcionario'],
  ])('resolve o guia e as etapas principais de %s', (role, expectedHref) => {
    const guide = resolvePanelFlowGuide(role, 'user-1');

    expect(guide?.manualBaseHref).toBe(expectedHref);
    expect(guide?.stripSteps.length).toBeGreaterThan(0);
    expect(guide?.storageKey).toBe(getFlowGuideStorageKey('user-1', role));
  });

  it('retorna null para perfis fora do escopo (SUPORTE)', () => {
    expect(resolvePanelFlowGuide('SUPORTE', 'user-1')).toBeNull();
  });

  it('retorna apenas nós principais ou ramificações na faixa linear', () => {
    const guide = resolvePanelFlowGuide('INTEGRADOR', 'user-2');
    const kinds = guide?.stripSteps.map((step) => step.kind) ?? [];

    expect(kinds).not.toContain('actor');
    expect(kinds).not.toContain('decision');
  });

  it.each(['GESTOR', 'COORDENADOR'])(
    'habilita fluxo do integrador em modo consulta para %s',
    (role) => {
      const guide = resolvePanelFlowGuide(role, 'user-3');
      const referenceView = guide?.referenceView;

      expect(guide?.referenceLabel).toBe('Fluxo do integrador');
      expect(referenceView).toMatchObject({ manualBaseHref: '/academy/integrador' });
    },
  );

  it.each(['INTEGRADOR', 'FUNCIONARIO'])(
    'nao exibe alternador de consulta para %s',
    (role) => {
      const guide = resolvePanelFlowGuide(role, 'user-4');

      expect(guide?.referenceView).toBeUndefined();
    },
  );
});
