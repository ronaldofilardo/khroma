'use client';

import { useActionState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { toggleActorStatusAction } from '@/app/painel/actions';
import { initialFormState } from '@/lib/form-state';

export function IntegratorStatusButton({
  organizationId,
  isActive,
}: {
  readonly organizationId: string;
  readonly isActive: boolean;
}) {
  const [state, formAction, isPending] = useActionState(toggleActorStatusAction, initialFormState);

  return (
    <form action={formAction} className="inline-flex items-center gap-1">
      <input type="hidden" name="organizationId" value={organizationId} />
      <Button
        type="submit"
        size="sm"
        variant="outline"
        disabled={isPending}
        className={
          isActive
            ? 'text-xs text-[var(--status-danger-text)] border-[var(--status-danger-border)] hover:bg-[var(--status-danger-surface)]'
            : 'text-xs text-[var(--status-active-text)] border-[var(--status-active-border)] hover:bg-[var(--status-active-surface)]'
        }
      >
        {isPending ? 'Alterando…' : isActive ? 'Inativar' : 'Reativar'}
      </Button>
      {state.message && (
        <span className={`text-[10px] ${state.ok ? 'text-[var(--status-active-text)]' : 'text-[var(--status-danger-text)]'}`}>
          {state.message}
        </span>
      )}
    </form>
  );
}
