'use client';

import { logoutAction } from '@/app/painel/actions';

export function EstoquistaFooter() {
  return (
    <footer className="border-t border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-4 py-4 mt-auto">
      <div className="mx-auto flex max-w-4xl items-center justify-center">
        <form action={logoutAction} className="w-full sm:w-auto">
          <button
            type="submit"
            className="w-full sm:w-64 rounded-[var(--radius-md)] border border-red-200 bg-red-50/50 px-4 py-2 text-center text-sm font-medium text-red-700 transition-colors hover:bg-red-100 hover:text-red-800"
          >
            Sair do Sistema
          </button>
        </form>
      </div>
    </footer>
  );
}
