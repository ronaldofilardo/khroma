'use client';

import { logoutAction } from '@/app/painel/actions';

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

  return (
    <header className="border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-6 py-3 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <span className="text-sm font-bold text-[var(--color-text-primary)] truncate">
          {organizationName ?? 'KHROMA CRM'}
        </span>
        <span className="rounded bg-[var(--color-primary)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-primary-contrast)] shrink-0">
          {roleLabel}
        </span>
        {isDistributor && (
          <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-blue-800 shrink-0">
            Distribuidor
          </span>
        )}
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <span className="hidden sm:inline text-xs text-[var(--color-text-secondary)]">
          Operador: <strong className="text-[var(--color-text-primary)]">{userEmail}</strong>
        </span>

        <form action={logoutAction}>
          <button
            type="submit"
            aria-label="Sair do sistema"
            className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-red-200 bg-red-50/60 px-3 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 hover:text-red-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
          >
            <svg
              className="h-3.5 w-3.5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
              />
            </svg>
            <span>Sair do Sistema</span>
          </button>
        </form>
      </div>
    </header>
  );
}
