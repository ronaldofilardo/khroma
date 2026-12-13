'use client';

import { logoutAction } from '@/app/painel/actions';

export function EstoquistaFooter() {
  return (
    <footer className="border-t border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-4 py-4 mt-auto">
      <div className="mx-auto flex max-w-4xl items-center justify-center">
        <form action={logoutAction} className="w-full sm:w-auto">
          <button
            type="submit"
            className="w-full sm:w-64 rounded-[var(--radius-md)] border border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] px-4 py-2 text-center text-sm font-medium text-[var(--status-danger-text)] transition-colors hover:bg-[var(--status-danger-surface)] hover:text-[var(--status-danger-text)]"
          >
            Sair do Sistema
          </button>
        </form>
      </div>
    </footer>
  );
}
