'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import clsx from 'clsx';
import { AcademyIcon } from './icons';
import { ReturnToSystemLink } from './return-to-system-link';
import { NAV_GROUPS, PUBLIC_NAV, SUPPORT_NAV_ITEM } from '../content/nav';

/** Conteúdo da sidebar: marca, navegação agrupada e botão de retorno. */
export function SidebarContent({
  showSupportManual,
  onNavigate,
}: {
  showSupportManual: boolean;
  onNavigate: () => void;
}) {
  const pathname = usePathname();
  const visibleNav = showSupportManual ? [SUPPORT_NAV_ITEM, ...PUBLIC_NAV] : PUBLIC_NAV;

  return (
    <>
      {/* Cabeçalho mobile do drawer com botão de fechar visível */}
      <div className="flex items-center justify-between border-b border-[var(--academy-border)] px-4 py-3 lg:hidden">
        <span className="text-sm font-bold tracking-tight">KHROMA Academy</span>
        <button
          type="button"
          onClick={onNavigate}
          aria-label="Fechar menu"
          className="academy-btn academy-btn-ghost !px-2 !py-1.5"
        >
          <AcademyIcon name="x" className="h-5 w-5" />
        </button>
      </div>

      {/* Marca (visível só no desktop; no mobile ela fica na topbar) */}
      <div className="hidden border-b border-[var(--academy-border)] px-5 py-5 lg:block">
        <Link href="/academy" className="flex items-center gap-2.5" onClick={onNavigate}>
          <span className="flex h-9 w-9 items-center justify-center rounded-[var(--academy-radius-md)] bg-[var(--academy-accent-soft)]">
            <AcademyIcon name="graduation" className="h-5 w-5 text-[var(--academy-accent-text)]" />
          </span>
          <span>
            <span className="block text-sm font-bold tracking-tight">KHROMA Academy</span>
            <span className="block text-xs text-[var(--academy-text-3)]">Central de ajuda do sistema</span>
          </span>
        </Link>
      </div>

      <nav className="flex-1 px-3 py-4" aria-label="Manuais e recursos">
        <Link
          href="/academy"
          onClick={onNavigate}
          aria-current={pathname === '/academy' ? 'page' : undefined}
          className={clsx('academy-nav-item mb-2 lg:hidden', pathname === '/academy' && 'bg-[var(--academy-accent-soft)]')}
        >
          <AcademyIcon name="home" className="academy-nav-icon h-5 w-5" />
          Início do Academy
        </Link>

        {NAV_GROUPS.map((group) => (
          <div key={group.id} className="mb-5">
            <p className="px-3 pb-1.5 text-[0.6875rem] font-bold uppercase tracking-[0.08em] text-[var(--academy-text-3)]">
              {group.label}
            </p>
            <ul className="space-y-0.5">
              {visibleNav.filter((navEntry) => navEntry.group === group.id).map((navEntry) => {
                const href = `/academy/${navEntry.slug}`;
                const active = pathname === href;
                return (
                  <li key={navEntry.slug}>
                    <Link href={href} onClick={onNavigate} aria-current={active ? 'page' : undefined} className="academy-nav-item">
                      <AcademyIcon name={navEntry.icon} className="academy-nav-icon h-5 w-5" />
                      <span>{navEntry.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Rodapé: voltar ao sistema */}
      <div className="sticky bottom-0 border-t border-[var(--academy-border)] bg-[var(--academy-panel)] px-3 py-3">
        <Suspense
          fallback={
            <Link href="/painel" onClick={onNavigate} className="academy-btn academy-btn-primary w-full">
              <AcademyIcon name="arrow-right" className="h-4 w-4" />
              Voltar ao sistema
            </Link>
          }
        >
          <ReturnToSystemLink onNavigate={onNavigate} />
        </Suspense>
      </div>
    </>
  );
}
