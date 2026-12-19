import type { NavGroupId, NavItem, ProfileCard, RoadmapStep, SupportChannel } from './types';

export const NAV_GROUPS: readonly { id: NavGroupId; label: string }[] = [
  { id: 'perfis', label: 'Manuais por perfil' },
  { id: 'recursos', label: 'Recursos de apoio' },
];

export const SUPPORT_NAV_ITEM: NavItem = {
  slug: 'suporte',
  label: 'Suporte Global',
  icon: 'life-buoy',
  group: 'perfis',
};

export const PUBLIC_NAV: readonly NavItem[] = [
  { slug: 'gestor', label: 'Gestor Regional', icon: 'briefcase', group: 'perfis' },
  { slug: 'coordenador', label: 'Coordenador', icon: 'users', group: 'perfis' },
  { slug: 'integrador', label: 'Integrador', icon: 'handshake', group: 'perfis' },
  { slug: 'funcionario', label: 'Funcionário', icon: 'clipboard', group: 'perfis' },
  { slug: 'estoquista', label: 'Estoquista', icon: 'scan', group: 'perfis' },
  { slug: 'glossario', label: 'Glossário', icon: 'book', group: 'recursos' },
  { slug: 'modelos', label: 'Modelos de mensagem', icon: 'file-text', group: 'recursos' },
  { slug: 'atendimento', label: 'Falar com o suporte', icon: 'help', group: 'recursos' },
];

export const SUPPORT_PROFILE: ProfileCard = {
  slug: 'suporte',
  label: 'Suporte Global',
  tagline: 'Rede, faturamento, estoque e conformidade',
  icon: 'life-buoy',
};

export const PUBLIC_PROFILES: readonly ProfileCard[] = [
  { slug: 'gestor', label: 'Gestor Regional', tagline: 'Carteira, integradores, repasse e distribuição', icon: 'briefcase' },
  { slug: 'coordenador', label: 'Coordenador', tagline: 'Triagem de leads e conversão da região', icon: 'users' },
  { slug: 'integrador', label: 'Integrador', tagline: 'Clientes, equipamentos e financeiro', icon: 'handshake' },
  { slug: 'funcionario', label: 'Funcionário', tagline: 'Operação técnica da carteira', icon: 'clipboard' },
  { slug: 'estoquista', label: 'Estoquista', tagline: 'Conferência de entrada por scanner', icon: 'scan' },
];

export const ROADMAP: readonly RoadmapStep[] = [
  {
    title: 'Escolha seu perfil e leia o manual',
    description:
      'Cada perfil tem um manual próprio com o passo a passo de cada aba, menu e função do painel. Comece pela visão geral do seu papel.',
    href: '/academy#perfis',
  },
  {
    title: 'Conclua o checklist de boas-vindas',
    description:
      'Ao entrar no painel, o banner de onboarding mostra o que falta configurar para o seu perfil. Marque tudo antes de operar.',
    href: '/academy/gestor#visao-geral',
  },
  {
    title: 'Domine a tela do dia a dia',
    description:
      'Resumo + leads ou clientes: é por ali que seu trabalho passa todos os dias. Aprenda os status e as ações de cada linha da tabela.',
    href: '/academy/integrador#consumidores',
  },
  {
    title: 'Aprenda o fluxo financeiro do seu papel',
    description:
      'Faturamento, extrato, repasse ou financeiro: cada perfil enxerga uma fatia diferente do dinheiro. Saiba o que é seu e o que é do SUPORTE.',
    href: '/academy/integrador#financeiro',
  },
  {
    title: 'Use os recursos de apoio',
    description: 'Glossário de termos, modelos de mensagem prontos e a central de atendimento ficam na coluna de recursos.',
    href: '/academy/glossario#operacao',
  },
  {
    title: 'Conte com o suporte',
    description: 'Dúvida que não sai do manual? A página de atendimento reúne os canais e o FAQ geral do sistema.',
    href: '/academy/atendimento#canais',
  },
];

export const SUPPORT: readonly SupportChannel[] = [
  {
    label: 'Central de Ajuda (Academy)',
    value: '/academy',
    description: 'Este manual: guias por perfil, glossário e modelos.',
    href: '/academy',
  },
  {
    label: 'Painel de gestão',
    value: '/painel',
    description: 'Acessar o sistema (é preciso estar logado).',
    href: '/painel',
  },
  {
    label: 'Atendimento por e-mail',
    value: 'contato@khroma.com.br',
    description: 'Canal para dúvidas operacionais, financeiras e de equipamentos.',
    href: 'mailto:contato@khroma.com.br',
  },
];
