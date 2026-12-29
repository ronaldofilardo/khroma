'use client';

import clsx from 'clsx';
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { SidebarNavList } from '@/app/painel/components/sidebar-nav-list';
import { getNavSections } from '@/app/painel/components/sidebar-nav-resolver';
import { SidebarBrand } from '@/app/painel/components/sidebar-brand';
import { useIsDesktopNav, useNavDrawer } from '@/app/painel/components/nav-drawer-context';

type SidebarProps = {
  readonly userRole: string;
  readonly organizationName?: string;
  readonly isDistributor?: boolean;
};

const ROLE_LABELS: Readonly<Record<string, string>> = {
  SUPORTE: 'Suporte Global',
  ESTOQUISTA: 'Estoquista',
  PROCESSADOR: 'Processador',
  GESTOR: 'Gestor Regional',
  COORDENADOR: 'Coordenador',
  INTEGRADOR: 'Integrador',
  FUNCIONARIO: 'Funcionário',
};

export function Sidebar({ userRole, organizationName, isDistributor }: SidebarProps) {
  const currentPathname = usePathname();
  const sections = getNavSections(userRole, isDistributor);
  const { isOpen, close } = useNavDrawer();
  const isDesktop = useIsDesktopNav();
  const asideRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (isOpen && !isDesktop) {
      asideRef.current?.focus();
    }
  }, [isOpen, isDesktop]);

  const roleBadgeLabel = ROLE_LABELS[userRole] ?? userRole;

  return (
    <>
      {/* Véu do drawer: só existe no mobile/tablet */}
      <div
        aria-hidden="true"
        onClick={close}
        className={clsx(
          'fixed inset-0 z-40 bg-[var(--surface-scrim)] transition-opacity duration-200 pointer-fine:lg:hidden',
          isOpen ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
      />

      <aside
        ref={asideRef}
        id="painel-nav"
        tabIndex={-1}
        aria-label="Navegação principal"
        inert={!isOpen && !isDesktop}
        className={clsx(
          'flex w-72 max-w-[85vw] flex-col overflow-y-auto border-r border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-5 transition-transform duration-200 focus:outline-none',
          'fixed inset-y-0 left-0 z-50 h-dvh pb-[env(safe-area-inset-bottom)]',
          isOpen ? 'translate-x-0' : '-translate-x-full',
          'pointer-fine:lg:static pointer-fine:lg:z-auto pointer-fine:lg:h-auto pointer-fine:lg:min-h-dvh pointer-fine:lg:w-64 pointer-fine:lg:max-w-none pointer-fine:lg:translate-x-0 pointer-fine:lg:pb-5 pointer-fine:lg:transition-none',
        )}
      >
        <SidebarBrand
          roleBadgeLabel={roleBadgeLabel}
          organizationName={organizationName}
          isDistributor={isDistributor}
          onClose={close}
        />

        <SidebarNavList sections={sections} currentPathname={currentPathname} />
      </aside>
    </>
  );
}
