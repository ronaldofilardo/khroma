'use client';

import { logoutAction } from '@/app/painel/actions';
import { useNavDrawer } from '@/app/painel/components/nav-drawer-context';
import { Badge } from '@/design-system/primitives/badge';
import { ThemeToggle } from '@/design-system/theme/theme-toggle';

type PainelHeaderProps = {
  readonly userEmail: string;
  readonly userRole: string;
  readonly organizationName?: string;
  readonly isDistributor?: boolean;
};

export function formatRoleBadge(role: string): string {
  if (role === 'SUPORTE') return 'SUPORTE GLOBAL';
  if (role === 'GESTOR') return 'GESTOR REGIONAL';
  return role;
}

export function PainelHeader({
  userEmail,
  userRole,
  organizationName,
  isDistributor,
}: PainelHeaderProps) {
  const roleLabel = formatRoleBadge(userRole);
  const { isOpen, toggle } = useNavDrawer();

  return (
    <header className="khroma-painel-header sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-4 py-3 md:px-6">
      <div className="flex min-w-0 items-center gap-2 md:gap-3">
        <button
          type="button"
          onClick={toggle}
          aria-label={isOpen ? 'Fechar menu' : 'Abrir menu'}
          aria-expanded={isOpen}
          aria-controls="painel-nav"
          className="pointer-fine:lg:hidden inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--surface-card)] text-[var(--color-text-primary)] transition-colors hover:bg-[var(--surface-subtle)]"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2" aria-hidden="true">
            {isOpen ? (
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>
        <span className="truncate text-sm font-bold text-[var(--color-text-primary)]">
          {organizationName ?? 'KHROMA CRM'}
        </span>
        <Badge tone="brand" className="shrink-0 text-[11px]">
          {roleLabel}
        </Badge>
        {isDistributor && (
          <span className="hidden md:inline-flex">
            <Badge tone="notice" size="xs">Distribuidor</Badge>
          </span>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2 md:gap-3">
        <span className="hidden text-xs text-[var(--color-text-secondary)] xl:inline">
          Operador: <strong className="text-[var(--color-text-primary)]">{userEmail}</strong>
        </span>

        <ThemeToggle />

        <form action={logoutAction}>
          <button
            type="submit"
            aria-label="Sair do sistema"
            className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--status-danger-text)] transition-colors hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] md:px-3"
          >
            <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
              />
            </svg>
            <span className="hidden sm:inline">Sair do Sistema</span>
          </button>
        </form>
      </div>
    </header>
  );
}
