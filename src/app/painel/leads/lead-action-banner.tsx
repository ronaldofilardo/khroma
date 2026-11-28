'use client';

import type { FormState } from '@/lib/form-state';

/** Faixa de resultado de uma ação: sucesso em verde, falha em vermelho. */
export function ActionStateBanner({ state }: { readonly state: FormState }) {
  if (state.ok && state.message) {
    return (
      <div className="rounded bg-green-500/15 border border-green-500/30 p-3 text-sm text-green-300">
        {state.message}
      </div>
    );
  }

  if (!state.ok && state.message) {
    return (
      <div className="rounded bg-red-500/15 border border-red-500/30 p-3 text-sm text-red-300">
        {state.message}
      </div>
    );
  }

  return null;
}
