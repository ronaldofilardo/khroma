import { describe, expect, it } from 'vitest';
import { getQuickActions } from './quick-actions-config';

const hrefsOf = (role: string): string[] => getQuickActions(role).map((action) => action.href);

describe('atalhos rápidos por perfil', () => {
  it('INTEGRADOR nunca recebe atalho para gestão, integradores ou apuração', () => {
    const hrefs = hrefsOf('INTEGRADOR');
    expect(hrefs).not.toContain('/painel/gestores');
    expect(hrefs).not.toContain('/painel/integradores');
    expect(hrefs).not.toContain('/painel/apuracao');
  });

  it('INTEGRADOR cadastra cliente e funcionário', () => {
    expect(getQuickActions('INTEGRADOR').map((action) => action.title)).toEqual([
      '+ Novo Cliente',
      '+ Cadastrar Funcionário',
    ]);
  });

  it('GESTOR não recebe atalho para cadastro de gestor nem apuração', () => {
    const hrefs = hrefsOf('GESTOR');
    expect(hrefs).not.toContain('/painel/gestores');
    expect(hrefs).not.toContain('/painel/apuracao');
  });

  it('SUPORTE mantém os três atalhos de administração', () => {
    expect(hrefsOf('SUPORTE')).toEqual(['/painel/gestores', '/painel/integradores', '/painel/apuracao']);
  });

  it('perfil sem ação definida recebe lista vazia', () => {
    expect(getQuickActions('FUNCIONARIO')).toEqual([]);
    expect(getQuickActions('PAPEL_INEXISTENTE')).toEqual([]);
  });
});
