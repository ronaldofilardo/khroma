import Link from 'next/link';
import clsx from 'clsx';
import type { NavSection } from '@/app/painel/components/sidebar-nav-sections';

/** Lista de navegação do sidebar: camada 30% estrutura com indicador 10% contido no item ativo. */
export function SidebarNavList({
  sections,
  currentPathname,
}: {
  readonly sections: readonly NavSection[];
  readonly currentPathname: string;
}) {
  return (
    <nav className="flex flex-1 flex-col gap-5">
      {sections.map((section) => (
        <div key={section.sectionTitle}>
          <div className="mb-1.5 px-3 text-xs font-medium text-[var(--text-muted)]">
            {section.sectionTitle}
          </div>
          <ul className="flex flex-col gap-1">
            {section.items.map((navItem) => {
              const isActive =
                navItem.href === '/painel'
                  ? currentPathname === '/painel'
                  : currentPathname.startsWith(navItem.href);
              const linkHref =
                navItem.href.startsWith('/academy') && currentPathname.startsWith('/painel')
                  ? `${navItem.href}?from=${encodeURIComponent(currentPathname)}`
                  : navItem.href;

              return (
                <li key={navItem.href}>
                  <Link
                    href={linkHref}
                    aria-current={isActive ? 'page' : undefined}
                    className={clsx(
                      'flex items-center rounded-[var(--radius-md)] px-3 py-2 text-sm transition-colors',
                      isActive
                        ? 'border-l-2 border-[var(--accent-brand-text)] bg-[var(--accent-brand-subtle)] font-semibold text-[var(--text-primary)]'
                        : 'border-l-2 border-transparent font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-card)] hover:text-[var(--text-primary)]',
                    )}
                  >
                    <span>{navItem.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
