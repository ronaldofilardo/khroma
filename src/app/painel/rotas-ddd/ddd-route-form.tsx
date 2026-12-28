'use client';

import type { FormState } from '@/lib/form-state';
import type { PartnerOption } from './partner-option';
import { DddRouteFields } from './ddd-route-fields';
import { Heading } from '@/design-system/typography/heading';

export interface DddRouteFormProps {
  readonly formState: FormState;
  readonly formAction: (payload: FormData) => void;
  readonly isPending: boolean;
  readonly partners: readonly PartnerOption[];
}

export function DddRouteForm({ formState, formAction, isPending, partners }: DddRouteFormProps) {
  return (
    <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6">
      <Heading as="h2" variant="section" className="font-bold">
        Cadastrar / Atualizar Rota
      </Heading>
      <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
        Defina qual organização parceira receberá os contatos deste DDD.
      </p>

      {formState.ok && formState.message && (
        <div className="mt-4 rounded bg-[var(--status-active-surface)] p-3 text-xs text-[var(--status-active-text)]">
          {formState.message}
        </div>
      )}
      {!formState.ok && formState.message && (
        <div className="mt-4 rounded bg-[var(--status-danger-surface)] p-3 text-xs text-[var(--status-danger-text)]">
          {formState.message}
        </div>
      )}

      <form action={formAction} className="mt-4 flex flex-col gap-4">
        <DddRouteFields partners={partners} isPending={isPending} />
      </form>
    </div>
  );
}
