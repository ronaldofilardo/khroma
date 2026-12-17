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
      sectionTitle: 'ESTOQUE CENTRAL',
      items: [
        { label: 'Entrada via Scanner', href: '/painel/distribuicao/scanner', badge: 'QR Code' },
      ],
    },
  ];
}

export function getGestorNavSections(isDistributor?: boolean): readonly NavSection[] {
  const sections: NavSection[] = [
    {
      sectionTitle: 'MINHA CARTEIRA',
      items: [
        { label: 'Resumo da Carteira', href: '/painel' },
        { label: 'Leads da Região', href: '/painel/meus-leads' },
        { label: 'Extrato de Repasse', href: '/painel/extrato' },
      ],
    },
    {
      sectionTitle: 'INTEGRADORES',
      items: [
        { label: 'Meus Integradores', href: '/painel/integradores' },
        { label: 'Contestações', href: '/painel/contestacoes' },
      ],
    },
  ];

  if (isDistributor) {
    sections.push({
      sectionTitle: 'DISTRIBUIÇÃO DE HARDWARE',
      items: [{ label: 'Estoque de Distribuição', href: '/painel/distribuicao', badge: 'Hardware' }],
    });
  }

  sections.push({
    sectionTitle: 'EQUIPE INTERNA',
    items: [{ label: 'Coordenadores', href: '/painel/equipe' }],
  });

  return sections;
}

export function getIntegratorNavSections(): readonly NavSection[] {
  return [
    {
      sectionTitle: 'MINHA OPERAÇÃO',
      items: [
        { label: 'Resumo', href: '/painel' },
        { label: 'Meus Leads', href: '/painel/meus-leads' },
        { label: 'Meus Equipamentos & Pedidos', href: '/painel/equipamentos', badge: 'Hardware' },
        { label: 'Clientes', href: '/painel/consumidores' },
        { label: 'Financeiro', href: '/painel/financeiro' },
      ],
    },
    {
      sectionTitle: 'EQUIPE TÉCNICA',
      items: [{ label: 'Funcionários', href: '/painel/equipe' }],
    },
  ];
}
