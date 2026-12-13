export type OnboardingStepDefinition = {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly actionHref: string;
  readonly actionLabel: string;
  readonly isSoloDismissable?: boolean;
  readonly soloDismissLabel?: string;
};

export const ROLE_CHECKLISTS: Record<string, readonly OnboardingStepDefinition[]> = {
  SUPORTE: [
    { id: 'CATALOG', title: 'Catálogo de Produtos', description: 'Cadastre ou revise os equipamentos e serviços disponíveis.', actionHref: '/painel/configuracoes', actionLabel: 'Acessar Catálogo' },
    { id: 'LICENSES', title: 'Tabela de Licenças', description: 'Defina os preços base de licenças de software e módulos por totem.', actionHref: '/painel/configuracoes', actionLabel: 'Configurar Licenças' },
    { id: 'MANAGERS', title: 'Gestores & Distribuidores', description: 'Credencie os gestores regionais e vincule suas faixas de DDD.', actionHref: '/painel/gestores', actionLabel: 'Ver Gestores' },
    { id: 'COMPLIANCE', title: 'Políticas & Termos', description: 'Audite os termos de adesão e histórico de conformidade legal.', actionHref: '/painel/compliance', actionLabel: 'Auditar Compliance' },
  ],
  GESTOR: [
    { id: 'TERMS', title: 'Termo de Parceria', description: 'Revise o termo de parceria e aceite as diretrizes operacionais.', actionHref: '/painel/compliance', actionLabel: 'Revisar Termo' },
    { id: 'INTEGRATORS', title: 'Integradores Credenciados', description: 'Cadastre ou acompanhe a carteira de empresas integradoras.', actionHref: '/painel/gestores', actionLabel: 'Acessar Integradores' },
    { id: 'GESTOR_TEAM', title: 'Equipe de Coordenadores (Opcional)', description: 'Convide coordenadores para ajudar na triagem de leads e suporte.', actionHref: '/painel/equipe', actionLabel: 'Adicionar Equipe', isSoloDismissable: true, soloDismissLabel: 'Operação individual (Sem coordenadores)' },
    { id: 'METRICS', title: 'Indicadores & Repasse', description: 'Acompanhe a volumetria de equipamentos ativos e taxas operacionais.', actionHref: '/painel/financeiro', actionLabel: 'Ver Financeiro' },
  ],
  COORDENADOR: [
    { id: 'LEADS', title: 'Triagem de Oportunidades', description: 'Receba, qualifique e distribua leads aos integradores regionais.', actionHref: '/painel/leads', actionLabel: 'Triar Leads' },
    { id: 'INTEGRATORS', title: 'Integradores Regionais', description: 'Acompanhe o desempenho e a carga operacional dos integradores.', actionHref: '/painel/gestores', actionLabel: 'Ver Carteira' },
  ],
  INTEGRADOR: [
    { id: 'TERMS', title: 'Termo de Adesão', description: 'Formalize sua adesão digital às regras e termos de conformidade.', actionHref: '/painel/compliance', actionLabel: 'Assinar Termo' },
    { id: 'BILLING', title: 'Configuração de Cobrança', description: 'Configure o fluxo de faturamento e integração com gateway Asaas.', actionHref: '/painel/financeiro', actionLabel: 'Configurar Conta' },
    { id: 'CONSUMERS', title: '1º Cliente', description: 'Cadastre seu primeiro condomínio ou empresa cliente.', actionHref: '/painel/consumidores', actionLabel: 'Novo Cliente' },
    { id: 'INTEGRADOR_TEAM', title: 'Equipe Técnica (Opcional)', description: 'Cadastre técnicos de instalação para apontamento em campo.', actionHref: '/painel/equipe', actionLabel: 'Adicionar Técnico', isSoloDismissable: true, soloDismissLabel: 'Eu realizo as instalações (Sem equipe adicional)' },
  ],
  FUNCIONARIO: [
    { id: 'GPS_PERMISSION', title: 'Geolocalização de Instalação', description: 'Confira as permissões de GPS para check-in de ativos instalados.', actionHref: '/painel/consumidores', actionLabel: 'Ver Permissões' },
    { id: 'INVENTORY', title: 'Ativos em Campo', description: 'Consulte os equipamentos físicos vinculados às suas ordens de serviço.', actionHref: '/painel/consumidores', actionLabel: 'Consultar Ativos' },
  ],
};

/**
 * Perfis com guia opcional (SUPORTE / admin): o guia começa recolhido e não é exibido como obrigação.
 * O mesmo perfil recebe feedback silencioso em ações de rotina: só erros aparecem em toast.
 */
const OPTIONAL_ONBOARDING_ROLES: ReadonlySet<string> = new Set(['SUPORTE']);

export function isOptionalOnboarding(role: string): boolean {
  return OPTIONAL_ONBOARDING_ROLES.has(role);
}
