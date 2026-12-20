export type OnboardingCompletionMode = 'AUTO' | 'MANUAL' | 'SOLO';

export type OnboardingStepDefinition = {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly actionHref: string;
  readonly actionLabel: string;
  readonly completionMode: OnboardingCompletionMode;
  readonly isSoloDismissable?: boolean;
  readonly soloDismissLabel?: string;
};

export const ROLE_CHECKLISTS: Record<string, readonly OnboardingStepDefinition[]> = {
  SUPORTE: [
    { id: 'CATALOG', title: 'Catálogo de Produtos', description: 'Cadastre ou revise os equipamentos e serviços disponíveis.', actionHref: '/painel/configuracoes', actionLabel: 'Acessar Catálogo', completionMode: 'AUTO' },
    { id: 'LICENSES', title: 'Tabela de Licenças', description: 'Defina os preços base de licenças de software e módulos por totem.', actionHref: '/painel/configuracoes', actionLabel: 'Configurar Licenças', completionMode: 'AUTO' },
    { id: 'MANAGERS', title: 'Gestores & Distribuidores', description: 'Credencie os gestores regionais e vincule suas faixas de DDD.', actionHref: '/painel/gestores', actionLabel: 'Ver Gestores', completionMode: 'AUTO' },
    { id: 'COMPLIANCE', title: 'Aceites & Auditoria', description: 'Audite a situação e o histórico de aceites eletrônicos por perfil.', actionHref: '/painel/auditoria?aba=aceites', actionLabel: 'Auditar Aceites', completionMode: 'MANUAL' },
  ],
  GESTOR: [
    { id: 'TERMS', title: 'Termo de Parceria', description: 'Revise o termo de parceria e aceite as diretrizes operacionais.', actionHref: '/termos', actionLabel: 'Revisar Termos', completionMode: 'AUTO' },
    { id: 'INTEGRATORS', title: 'Integradores Credenciados', description: 'Cadastre ou acompanhe a carteira de empresas integradoras.', actionHref: '/painel/gestores', actionLabel: 'Acessar Integradores', completionMode: 'AUTO' },
    { id: 'GESTOR_TEAM', title: 'Equipe de Coordenadores (Opcional)', description: 'Convide coordenadores para ajudar na triagem de leads e suporte.', actionHref: '/painel/equipe', actionLabel: 'Adicionar Equipe', completionMode: 'SOLO', isSoloDismissable: true, soloDismissLabel: 'Operação individual (Sem coordenadores)' },
    { id: 'METRICS', title: 'Indicadores & Repasse', description: 'Acompanhe a volumetria de equipamentos ativos e taxas operacionais.', actionHref: '/painel/financeiro', actionLabel: 'Ver Financeiro', completionMode: 'MANUAL' },
  ],
  COORDENADOR: [
    { id: 'LEADS', title: 'Triagem de Oportunidades', description: 'Receba, qualifique e distribua leads aos integradores regionais.', actionHref: '/painel/leads', actionLabel: 'Triar Leads', completionMode: 'MANUAL' },
    { id: 'INTEGRATORS', title: 'Integradores Regionais', description: 'Acompanhe o desempenho e a carga operacional dos integradores.', actionHref: '/painel/gestores', actionLabel: 'Ver Carteira', completionMode: 'MANUAL' },
  ],
  INTEGRADOR: [
    { id: 'TERMS', title: 'Termo de Adesão', description: 'Formalize sua adesão digital às regras e termos de conformidade.', actionHref: '/termos', actionLabel: 'Revisar Termos', completionMode: 'AUTO' },
    { id: 'BILLING', title: 'Configuração de Cobrança', description: 'Configure o fluxo de faturamento e integração com gateway Asaas.', actionHref: '/painel/financeiro', actionLabel: 'Configurar Conta', completionMode: 'AUTO' },
    { id: 'CONSUMERS', title: '1º Cliente', description: 'Cadastre seu primeiro condomínio ou empresa cliente.', actionHref: '/painel/consumidores', actionLabel: 'Novo Cliente', completionMode: 'AUTO' },
    { id: 'INTEGRADOR_TEAM', title: 'Equipe Técnica (Opcional)', description: 'Cadastre técnicos de instalação para apontamento em campo.', actionHref: '/painel/equipe', actionLabel: 'Adicionar Técnico', completionMode: 'SOLO', isSoloDismissable: true, soloDismissLabel: 'Eu realizo as instalações (Sem equipe adicional)' },
  ],
  FUNCIONARIO: [
    { id: 'GPS_PERMISSION', title: 'Geolocalização de Instalação', description: 'Confira as permissões de GPS para check-in de ativos instalados.', actionHref: '/painel/consumidores', actionLabel: 'Ver Permissões', completionMode: 'MANUAL' },
    { id: 'INVENTORY', title: 'Ativos em Campo', description: 'Consulte os equipamentos físicos vinculados às suas ordens de serviço.', actionHref: '/painel/consumidores', actionLabel: 'Consultar Ativos', completionMode: 'MANUAL' },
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
