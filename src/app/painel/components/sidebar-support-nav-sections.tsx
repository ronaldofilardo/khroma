import type { NavSection } from '@/app/painel/components/sidebar-nav-sections';

/** Seções de navegação do papel SUPORTE (visão global do painel). */
export function getSupportNavSections(): readonly NavSection[] {
  return [
    {
      sectionTitle: 'VISÃO GERAL',
      items: [{ label: 'Indicadores & KPIs', href: '/painel' }],
    },
    {
      sectionTitle: 'LEADS & ROTAS REGIONAIS',
      items: [
        { label: 'Leads Recebidos', href: '/painel/leads' },
        { label: 'Roteamento por DDD', href: '/painel/rotas-ddd' },
      ],
    },
    {
      sectionTitle: 'HIERARQUIA COMERCIAL',
      items: [
        { label: 'Gestores (Masters)', href: '/painel/gestores' },
        { label: 'Carteiras em Custódia', href: '/painel/custodia', badge: 'Alerta' },
      ],
    },
    {
      sectionTitle: 'FINANCEIRO & REGRAS',
      items: [
        { label: 'Faturamento', href: '/painel/faturamento' },
        { label: 'Apuração & Distribuição', href: '/painel/apuracao' },
      ],
    },
    {
      sectionTitle: 'CATÁLOGO & ESTOQUE',
      items: [
        { label: 'Configurações do SUPORTE', href: '/painel/configuracoes' },
        { label: 'Gestão de Estoque', href: '/painel/distribuicao', badge: 'Lotes' },
      ],
    },
    {
      sectionTitle: 'COMPLIANCE & INTEGRAÇÕES',
      items: [
        { label: 'Compliance & Termos', href: '/painel/compliance' },
        { label: 'Integrações Externas', href: '/painel/integracoes', badge: 'Pendência' },
        { label: 'Simulador de Sinal', href: '/painel/simulador' },
      ],
    },
    {
      sectionTitle: 'GOVERNANÇA',
      items: [{ label: 'Trilha de Auditoria', href: '/painel/auditoria' }],
    },
  ];
}
