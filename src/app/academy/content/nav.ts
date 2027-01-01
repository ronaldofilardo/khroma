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
  tagline: 'Visão Executiva, rede, faturamento, Setup, estoque e auditoria',
  icon: 'life-buoy',
};

export const PUBLIC_PROFILES: readonly ProfileCard[] = [
  { slug: 'gestor', label: 'Gestor Regional', tagline: 'Carteira, Extrato B2B, NF de repasse e distribuição', icon: 'briefcase' },
  { slug: 'coordenador', label: 'Coordenador', tagline: 'Triagem e acompanhamento de leads da região', icon: 'users' },
  { slug: 'integrador', label: 'Integrador', tagline: 'Clientes, equipamentos, GPS e financeiro', icon: 'handshake' },
  { slug: 'funcionario', label: 'Funcionário', tagline: 'Operação técnica e check-in de localização', icon: 'clipboard' },
  { slug: 'estoquista', label: 'Estoquista', tagline: 'Conferência de entrada por scanner', icon: 'scan' },
];

export const ROADMAP: readonly RoadmapStep[] = [
  {
    title: 'Escolha seu perfil e leia o manual',
    description:
      'Cada perfil tem um manual próprio com o passo a passo de cada tela e botão do painel.',
    href: '/academy#perfis',
  },
  {
    title: 'Aceite os termos e conclua o guia inicial',
    description:
      'No primeiro acesso, aceite os termos vigentes (exceto Estoquista) e conclua o guia de primeiros passos na home.',
    href: '/academy/gestor#visao-geral',
  },
  {
    title: 'Domine a tela do dia a dia',
    description:
      'Clientes, equipamentos e check-in de localização: aprenda cada etapa e o significado de cada etiqueta.',
    href: '/academy/integrador#consumidores',
  },
  {
    title: 'Entenda o financeiro do seu papel',
    description:
      'Cobrança pelo Asaas, fechamento mensal, saúde financeira ou repasses: cada perfil vê apenas a sua parte.',
    href: '/academy/integrador#financeiro',
  },
  {
    title: 'Use os recursos de apoio',
    description: 'Glossário simples, mensagens prontas para WhatsApp e atendimento ficam na coluna de recursos.',
    href: '/academy/glossario#operacao',
  },
  {
    title: 'Conte com o suporte',
    description: 'Dúvida que não resolveu no manual? Veja os canais e as perguntas frequentes.',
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
