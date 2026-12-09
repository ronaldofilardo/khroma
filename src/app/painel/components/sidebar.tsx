'use client';

import { usePathname } from 'next/navigation';
import { logoutAction } from '@/app/painel/actions';
import {
  getEstoquistaNavSections,
  getGestorNavSections,
  getIntegratorNavSections,
  type NavSection,
} from '@/app/painel/components/sidebar-nav-sections';
import { getSupportNavSections } from '@/app/painel/components/sidebar-support-nav-sections';
import { SidebarNavList } from '@/app/painel/components/sidebar-nav-list';

type SidebarProps = {
  readonly userEmail: string;
  readonly userRole: string;
  readonly organizationName?: string;
  readonly isDistributor?: boolean;
};

function getNavSections(role: string, isDistributor?: boolean): readonly NavSection[] {
  if (role === 'SUPORTE') return getSupportNavSections();
  if (role === 'ESTOQUISTA') return getEstoquistaNavSections();
  if (role === 'GESTOR') return getGestorNavSections(isDistributor);
  if (role === 'COORDENADOR') return getGestorNavSections(false);
  if (role === 'INTEGRADOR') return getIntegratorNavSections();
  return getIntegratorNavSections().map((section) => ({
    ...section,
    items: section.items.filter(
      (navItem) => navItem.href !== '/painel/meus-leads' && navItem.href !== '/painel/equipamentos',
    ),
  }));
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
      <SidebarNavList sections={sections} currentPathname={currentPathname} />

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
