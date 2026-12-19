'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import clsx from 'clsx';
import { ThemeToggle } from '@/design-system/theme/theme-toggle';
import { AcademyIcon } from './icons';
import { SidebarContent } from './sidebar-content';

/**
 * Shell do Academy: sidebar fixa (drawer no mobile) + conteúdo.
 * Escopado em `.academy-theme` para isolar o tema do resto do app.
 */
export function AcademyShell({
  children,
  showSupportManual,
}: {
  children: ReactNode;
  showSupportManual: boolean;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Fecha o drawer ao navegar (mobile).
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <div className="academy-theme min-h-dvh bg-[var(--academy-bg)] text-[var(--academy-text)]">
      {/* Topbar mobile */}
      <header className="sticky top-0 z-40 flex items-center gap-3 border-b border-[var(--academy-border)] bg-[var(--academy-panel)] px-4 py-3 lg:hidden">
        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          aria-expanded={open}
          aria-controls="academy-sidebar"
          aria-label={open ? 'Fechar menu' : 'Abrir menu'}
          className="academy-btn academy-btn-ghost !px-2.5 !py-2"
        >
          <AcademyIcon name={open ? 'x' : 'menu'} />
        </button>
        <Link href="/academy" className="flex items-center gap-2 font-semibold tracking-tight">
          <AcademyIcon name="graduation" className="h-5 w-5 text-[var(--academy-accent-text)]" />
          KHROMA Academy
        </Link>
        <div className="ml-auto">
          <ThemeToggle />
        </div>
      </header>

      {/* Véu do drawer (mobile) */}
      {open ? (
        <div role="presentation" onClick={() => setOpen(false)} className="fixed inset-0 z-40 bg-[var(--academy-scrim)] lg:hidden" />
      ) : null}

      <div className="flex">
        <aside
          id="academy-sidebar"
          aria-label="Navegação do Academy"
          className={clsx(
            'academy-sidebar fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col overflow-y-auto transform transition-transform duration-300',
            'lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0',
            open ? 'translate-x-0' : '-translate-x-full',
          )}
        >
          <SidebarContent showSupportManual={showSupportManual} onNavigate={() => setOpen(false)} />
        </aside>

        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
