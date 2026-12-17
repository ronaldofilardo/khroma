import { describe, expect, it } from 'vitest';
import { getNavSections } from './sidebar-nav-resolver';

function collectHrefs(role: string, isDistributor?: boolean): string[] {
  return getNavSections(role, isDistributor).flatMap((section) =>
    section.items.map((navItem) => navItem.href),
  );
}

describe('getNavSections', () => {
  it('inclui equipamentos e clientes para INTEGRADOR', () => {
    const hrefs = collectHrefs('INTEGRADOR');
    expect(hrefs).toContain('/painel/equipamentos');
    expect(hrefs).toContain('/painel/consumidores');
    expect(hrefs).toContain('/painel/meus-leads');
  });

  it('filtra meus-leads e equipamentos para FUNCIONARIO', () => {
    const hrefs = collectHrefs('FUNCIONARIO');
    expect(hrefs).toContain('/painel/consumidores');
    expect(hrefs).not.toContain('/painel/meus-leads');
    expect(hrefs).not.toContain('/painel/equipamentos');
  });

  it('inclui distribuição apenas quando GESTOR é distribuidor', () => {
    expect(collectHrefs('GESTOR', true)).toContain('/painel/distribuicao');
    expect(collectHrefs('GESTOR', false)).not.toContain('/painel/distribuicao');
    expect(collectHrefs('COORDENADOR')).not.toContain('/painel/distribuicao');
  });

  it('retorna navegação dedicada para SUPORTE e ESTOQUISTA', () => {
    expect(collectHrefs('SUPORTE')).toContain('/painel/distribuicao');
    expect(collectHrefs('ESTOQUISTA')).toContain('/painel/distribuicao/scanner');
  });
});
