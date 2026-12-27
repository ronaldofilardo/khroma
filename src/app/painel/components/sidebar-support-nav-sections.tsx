import type { NavSection } from '@/app/painel/components/sidebar-nav-sections';

/** Seções de navegação do papel SUPORTE consolidadas em 4 grupos sem badges decorativos. */
export function getSupportNavSections(): readonly NavSection[] {
  return [
    {
      sectionTitle: 'Operação',
      items: [
        { label: 'Indicadores & KPIs', href: '/painel' },
        { label: 'Leads Recebidos', href: '/painel/leads' },
        { label: 'Roteamento por DDD', href: '/painel/rotas-ddd' },
      ],
    },
    {
      sectionTitle: 'Rede comercial',
      items: [
        { label: 'Gestores (Masters)', href: '/painel/gestores' },
        { label: 'Integradores da Rede', href: '/painel/integradores' },
        { label: 'Carteiras em Custódia', href: '/painel/custodia' },
      ],
    },
    {
      sectionTitle: 'Financeiro',
      items: [
        { label: 'Visão Executiva', href: '/painel/financeiro-executivo' },
        { label: 'Faturamento', href: '/painel/faturamento' },
        { label: 'Apuração & Distribuição', href: '/painel/apuracao' },
      ],
    },
    {
      sectionTitle: 'Plataforma',
      items: [
        { label: 'Configurações do SUPORTE', href: '/painel/configuracoes' },
        { label: 'Gestão de Estoque', href: '/painel/distribuicao' },
        { label: 'Integrações Externas', href: '/painel/integracoes' },
        { label: 'Simulador de Sinal', href: '/painel/simulador' },
        { label: 'Trilha de Auditoria', href: '/painel/auditoria' },
      ],
    },
  ];
}
