import Link from 'next/link';
import clsx from 'clsx';
import type { NavSection } from '@/app/painel/components/sidebar-nav-sections';
import { Badge } from '@/design-system/primitives/badge';

/** Lista de navegação do sidebar com destaque do item ativo. */
export function SidebarNavList({
  sections,
  currentPathname,
}: {
  readonly sections: readonly NavSection[];
  readonly currentPathname: string;
}) {
  return (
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
                      <Badge tone="warning" size="xs">
                        {navItem.badge}
                      </Badge>
                    )}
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
