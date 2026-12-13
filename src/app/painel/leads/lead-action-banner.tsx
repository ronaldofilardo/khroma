'use client';

import type { FormState } from '@/lib/form-state';

/** Faixa de resultado de uma ação: sucesso em verde, falha em vermelho. */
export function ActionStateBanner({ state }: { readonly state: FormState }) {
  if (state.ok && state.message) {
    return (
      <div className="rounded bg-[var(--status-active-surface)] border border-[var(--status-active-border)] p-3 text-sm text-[var(--status-active-text)]">
        {state.message}
      </div>
    );
  }

  if (!state.ok && state.message) {
    return (
      <div className="rounded bg-[var(--status-danger-surface)] border border-[var(--status-danger-border)] p-3 text-sm text-[var(--status-danger-text)]">
        {state.message}
      </div>
    );
  }

  return null;
}
