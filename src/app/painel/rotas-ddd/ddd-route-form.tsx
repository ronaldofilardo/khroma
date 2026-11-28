'use client';

import type { FormState } from '@/lib/form-state';
import { DddRouteFields } from './ddd-route-fields';

export interface PartnerOption {
  readonly id: string;
  readonly name: string;
}

export interface DddRouteFormProps {
  readonly formState: FormState;
  readonly formAction: (payload: FormData) => void;
  readonly isPending: boolean;
  readonly partners: readonly PartnerOption[];
}

export function DddRouteForm({ formState, formAction, isPending, partners }: DddRouteFormProps) {
  return (
    <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6 shadow-sm">
      <h2 className="text-base font-bold text-[var(--color-text-primary)]">
        Cadastrar / Atualizar Rota
      </h2>
      <p className="mt-1 text-xs text-gray-500">
        Defina qual organização parceira receberá os contatos deste DDD.
      </p>

      {formState.ok && formState.message && (
        <div className="mt-4 rounded bg-green-50 p-3 text-xs text-green-800">
          {formState.message}
        </div>
      )}
      {!formState.ok && formState.message && (
        <div className="mt-4 rounded bg-red-50 p-3 text-xs text-red-800">
          {formState.message}
        </div>
      )}

      <form action={formAction} className="mt-4 flex flex-col gap-4">
        <DddRouteFields partners={partners} isPending={isPending} />
      </form>
    </div>
  );
}
