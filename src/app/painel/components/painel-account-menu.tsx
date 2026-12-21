'use client';

import { logoutAction } from '@/app/painel/actions';
import { ThemeToggle } from '@/design-system/theme/theme-toggle';
import { clearOfflineCheckins } from '@/modules/locations/client/offline-checkin-queue';

type PainelAccountMenuProps = {
  readonly userEmail: string;
};

/** Menu de operador, alternância de tema e saída neutra (sem alerta vermelho permanente). */
export function PainelAccountMenu({ userEmail }: PainelAccountMenuProps) {
  return (
    <div className="flex shrink-0 items-center gap-2 md:gap-3">
      <span className="hidden text-xs text-[var(--text-secondary)] sm:inline">
        <strong className="font-medium text-[var(--text-primary)]">{userEmail}</strong>
      </span>

      <ThemeToggle />

      <form action={logoutAction} onSubmit={() => void clearOfflineCheckins()}>
        <button
          type="submit"
          aria-label="Sair do sistema"
          className="inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] md:px-3"
        >
          <svg
            className="h-3.5 w-3.5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
            />
          </svg>
          <span className="hidden sm:inline">Sair</span>
        </button>
      </form>
    </div>
  );
}
