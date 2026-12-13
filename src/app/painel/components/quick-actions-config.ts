export type QuickAction = {
  readonly href: string;
  readonly title: string;
  readonly description: string;
};

/**
 * Atalhos da home por perfil. Cada rota só aparece para quem pode executar a ação
 * (espelha canCreateActor e as guardas de página). Sem atalho para ação bloqueada.
 */
const QUICK_ACTIONS_BY_ROLE: Readonly<Record<string, readonly QuickAction[]>> = {
  SUPORTE: [
    { href: '/painel/gestores', title: '+ Novo Gestor (Master)', description: 'Cadastrar nova empresa parceira de gestão regional' },
    { href: '/painel/integradores', title: '+ Novo Integrador', description: 'Cadastrar empresa integradora e vincular à carteira' },
    { href: '/painel/apuracao', title: 'Apuração & Distribuição', description: 'Gerar lotes, marcar pagamento e conciliar a base líquida' },
  ],
  GESTOR: [
    { href: '/painel/integradores', title: '+ Novo Integrador', description: 'Cadastrar empresa integradora e vincular à carteira' },
    { href: '/painel/equipe', title: '+ Novo Coordenador', description: 'Adicionar coordenador à equipe da carteira' },
  ],
  INTEGRADOR: [
    { href: '/painel/consumidores', title: '+ Novo Cliente', description: 'Cadastrar condomínio ou empresa cliente' },
    { href: '/painel/equipe', title: '+ Cadastrar Funcionário', description: 'Adicionar funcionário técnico à sua equipe' },
  ],
};

export function getQuickActions(role: string): readonly QuickAction[] {
  return QUICK_ACTIONS_BY_ROLE[role] ?? [];
}
