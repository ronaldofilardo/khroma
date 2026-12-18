import type { NavSection } from '@/app/painel/components/sidebar-nav-sections';

/** Menu do Coordenador: apenas rotas permitidas pelo RBAC (sem contestação, extrato ou equipe). */
export function getCoordenadorNavSections(): readonly NavSection[] {
  return [
    {
      sectionTitle: 'Operação',
      items: [
        { label: 'Resumo', href: '/painel' },
        { label: 'Leads da Região', href: '/painel/meus-leads' },
      ],
    },
  ];
}

/** Menu do Funcionário técnico: leitura operacional de clientes e financeiro (sem equipe ou leads). */
export function getFuncionarioNavSections(): readonly NavSection[] {
  return [
    {
      sectionTitle: 'Operação',
      items: [
        { label: 'Resumo', href: '/painel' },
        { label: 'Clientes', href: '/painel/consumidores' },
        { label: 'Financeiro', href: '/painel/financeiro' },
      ],
    },
  ];
}
