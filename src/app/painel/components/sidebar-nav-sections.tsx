export type NavItem = {
  readonly label: string;
  readonly href: string;
  readonly badge?: string;
};

export type NavSection = {
  readonly sectionTitle: string;
  readonly items: readonly NavItem[];
};

export function getEstoquistaNavSections(): readonly NavSection[] {
  return [
    {
      sectionTitle: 'Estoque central',
      items: [{ label: 'Entrada via Scanner', href: '/painel/distribuicao/scanner' }],
    },
  ];
}

export function getGestorNavSections(isDistributor?: boolean): readonly NavSection[] {
  const sections: NavSection[] = [
    {
      sectionTitle: 'Minha carteira',
      items: [
        { label: 'Resumo da Carteira', href: '/painel' },
        { label: 'Saúde Financeira', href: '/painel/saude-financeira' },
        { label: 'Leads da Região', href: '/painel/meus-leads' },
        { label: 'Extrato de Repasse', href: '/painel/extrato' },
      ],
    },
    {
      sectionTitle: 'Integradores',
      items: [
        { label: 'Meus Integradores', href: '/painel/integradores' },
        { label: 'Contestações', href: '/painel/contestacoes' },
      ],
    },
  ];

  sections.push(
    isDistributor
      ? {
          sectionTitle: 'Distribuição de hardware',
          items: [{ label: 'Estoque de Distribuição', href: '/painel/distribuicao' }],
        }
      : {
          sectionTitle: 'Equipamentos da carteira',
          items: [{ label: 'Equipamentos & Pedidos', href: '/painel/distribuicao' }],
        },
  );

  sections.push({
    sectionTitle: 'Equipe interna',
    items: [{ label: 'Coordenadores', href: '/painel/equipe' }],
  });

  return sections;
}

export function getIntegratorNavSections(): readonly NavSection[] {
  return [
    {
      sectionTitle: 'Minha operação',
      items: [
        { label: 'Resumo', href: '/painel' },
        { label: 'Meus Leads', href: '/painel/meus-leads' },
        { label: 'Meus Equipamentos & Pedidos', href: '/painel/equipamentos' },
        { label: 'Clientes', href: '/painel/consumidores' },
        { label: 'Financeiro', href: '/painel/financeiro' },
      ],
    },
    {
      sectionTitle: 'Equipe técnica',
      items: [{ label: 'Funcionários', href: '/painel/equipe' }],
    },
  ];
}
