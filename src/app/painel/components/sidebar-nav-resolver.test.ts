import { describe, expect, it } from 'vitest';
import { getNavSections } from './sidebar-nav-resolver';

function collectHrefs(role: string, isDistributor?: boolean): string[] {
  return getNavSections(role, isDistributor).flatMap((section) =>
    section.items.map((navItem) => navItem.href),
  );
}

describe('getNavSections', () => {
  it('inclui equipamentos, clientes e equipe para INTEGRADOR', () => {
    const hrefs = collectHrefs('INTEGRADOR');
    expect(hrefs).toContain('/painel/equipamentos');
    expect(hrefs).toContain('/painel/consumidores');
    expect(hrefs).toContain('/painel/meus-leads');
    expect(hrefs).toContain('/painel/equipe');
  });

  it('limita FUNCIONARIO às rotas de leitura operacional sem financeiro, equipe, leads ou equipamentos', () => {
    const hrefs = collectHrefs('FUNCIONARIO');
    expect(hrefs).toContain('/painel/consumidores');
    expect(hrefs).not.toContain('/painel/financeiro');
    expect(hrefs).not.toContain('/painel/equipe');
    expect(hrefs).not.toContain('/painel/meus-leads');
    expect(hrefs).not.toContain('/painel/equipamentos');
  });

  it('limita COORDENADOR às rotas de leads sem contestações, extrato, integradores ou equipe', () => {
    const hrefs = collectHrefs('COORDENADOR');
    expect(hrefs).toContain('/painel/meus-leads');
    expect(hrefs).not.toContain('/painel/contestacoes');
    expect(hrefs).not.toContain('/painel/extrato');
    expect(hrefs).not.toContain('/painel/integradores');
    expect(hrefs).not.toContain('/painel/equipe');
    expect(hrefs).not.toContain('/painel/distribuicao');
  });

  it('inclui distribuição apenas quando GESTOR é distribuidor e inclui Saúde Financeira', () => {
    expect(collectHrefs('GESTOR', true)).toContain('/painel/distribuicao');
    expect(collectHrefs('GESTOR', false)).not.toContain('/painel/distribuicao');
    expect(collectHrefs('GESTOR', false)).toContain('/painel/saude-financeira');
    expect(collectHrefs('COORDENADOR')).not.toContain('/painel/saude-financeira');
  });

  it('retorna navegação dedicada para SUPORTE e ESTOQUISTA', () => {
    expect(collectHrefs('SUPORTE')).toContain('/painel/distribuicao');
    expect(collectHrefs('ESTOQUISTA')).toContain('/painel/distribuicao/scanner');
  });

  it.each([
    ['SUPORTE', '/academy/suporte'],
    ['GESTOR', '/academy/gestor'],
    ['COORDENADOR', '/academy/coordenador'],
    ['INTEGRADOR', '/academy/integrador'],
    ['FUNCIONARIO', '/academy/funcionario'],
    ['ESTOQUISTA', '/academy/estoquista'],
  ])('inclui o manual do Academy correto para %s', (role, expectedHref) => {
    expect(collectHrefs(role)).toContain(expectedHref);
  });
});
