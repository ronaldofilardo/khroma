'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import clsx from 'clsx';
import { logoutAction } from '@/app/painel/actions';

type SidebarProps = {
  readonly userEmail: string;
  readonly userRole: string;
  readonly organizationName?: string;
  readonly isDistributor?: boolean;
};

type NavItem = {
  readonly label: string;
  readonly href: string;
  readonly badge?: string;
};

type NavSection = {
  readonly sectionTitle: string;
  readonly items: readonly NavItem[];
};

function getEstoquistaNavSections(): readonly NavSection[] {
  return [
    {
      sectionTitle: 'ESTOQUE CENTRAL',
      items: [
        { label: 'Entrada via Scanner', href: '/painel/estoque/scanner', badge: 'QR Code' },
        { label: 'Lotes de Entrada', href: '/painel/estoque' },
      ],
    },
  ];
}

function getGestorNavSections(isDistributor?: boolean): readonly NavSection[] {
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
      items: [{ label: 'Meus Integradores', href: '/painel/integradores' }],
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

function getIntegratorNavSections(): readonly NavSection[] {
  return [
    {
      sectionTitle: 'MINHA OPERAÇÃO',
      items: [
        { label: 'Resumo', href: '/painel' },
        { label: 'Meus Leads', href: '/painel/meus-leads' },
        { label: 'Meus Equipamentos & Pedidos', href: '/painel/equipamentos', badge: 'Hardware' },
        { label: 'Consumidores Finais', href: '/painel/consumidores' },
        { label: 'Financeiro', href: '/painel/financeiro' },
      ],
    },
    {
      sectionTitle: 'EQUIPE TÉCNICA',
      items: [{ label: 'Funcionários', href: '/painel/equipe' }],
    },
  ];
}

function getSupportNavSections(): readonly NavSection[] {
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
        { label: 'Gestão de Estoque', href: '/painel/estoque', badge: 'Lotes' },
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

function getNavSections(role: string, isDistributor?: boolean): readonly NavSection[] {
  if (role === 'ESTOQUISTA') return getEstoquistaNavSections();
  if (role === 'GESTOR') return getGestorNavSections(isDistributor);
  if (role === 'INTEGRADOR') return getIntegratorNavSections();
  return getSupportNavSections();
}

export function Sidebar({ userEmail, userRole, organizationName, isDistributor }: SidebarProps) {
  const currentPathname = usePathname();
  const sections = getNavSections(userRole, isDistributor);

  const roleBadgeLabel =
    userRole === 'SUPORTE'
      ? 'SUPORTE GLOBAL'
      : userRole === 'ESTOQUISTA'
        ? 'ESTOQUISTA'
        : userRole === 'GESTOR'
          ? 'GESTOR REGIONAL'
          : userRole;

  return (
    <aside className="flex w-full flex-col border-r border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-5 md:min-h-screen md:w-64">
      {/* Brand Header */}
      <div className="mb-6 border-b border-[var(--color-border-strong)] pb-4">
        <div className="text-xl font-bold tracking-tight text-[var(--color-text-primary)]">
          KHROMA CRM
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-1.5">
          <span className="inline-block rounded bg-[var(--color-primary)] px-2 py-0.5 text-xs font-semibold text-[var(--color-primary-contrast)]">
            {roleBadgeLabel}
          </span>
          {isDistributor && (
            <span className="inline-block rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-blue-800">
              Distribuidor Autorizado
            </span>
          )}
        </div>

        <div className="mt-3 text-xs text-[var(--color-text-secondary)]">
          {organizationName && (
            <div className="font-semibold text-gray-900">{organizationName}</div>
          )}
          <div>Operador: <strong>{userEmail}</strong></div>
        </div>
      </div>

      {/* Nav List */}
      <nav className="flex flex-1 flex-col gap-6">
        {sections.map((section) => (
          <div key={section.sectionTitle}>
            <div className="mb-2 text-xs font-bold tracking-wider text-[var(--color-text-muted)] uppercase">
              {section.sectionTitle}
            </div>
            <ul className="flex flex-col gap-1">
              {section.items.map((navItem) => {
                const isActive =
                  navItem.href === '/painel'
                    ? currentPathname === '/painel'
                    : currentPathname.startsWith(navItem.href);

                return (
                  <li key={navItem.href}>
                    <Link
                      href={navItem.href}
                      className={clsx(
                        'flex items-center justify-between rounded-[var(--radius-md)] px-3 py-2 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-[var(--color-primary)] text-[var(--color-primary-contrast)]'
                          : 'text-[var(--color-text-primary)] hover:bg-[var(--color-surface)]',
                      )}
                    >
                      <span>{navItem.label}</span>
                      {navItem.badge && !isActive && (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                          {navItem.badge}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Footer / Logout */}
      <div className="mt-8 border-t border-[var(--color-border-strong)] pt-4">
        <form action={logoutAction}>
          <button
            type="submit"
            className="w-full rounded-[var(--radius-md)] border border-[var(--color-border-strong)] px-3 py-2 text-center text-sm font-medium text-[var(--color-text-primary)] transition-colors hover:bg-red-50 hover:text-red-700"
          >
            Sair do Sistema
          </button>
        </form>
      </div>
    </aside>
  );
}
