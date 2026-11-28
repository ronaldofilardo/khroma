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
            ? 'text-xs text-rose-700 border-rose-200 hover:bg-rose-50'
            : 'text-xs text-emerald-700 border-emerald-200 hover:bg-emerald-50'
        }
      >
        {isPending ? 'Alterando…' : isActive ? 'Inativar' : 'Reativar'}
      </Button>
      {state.message && (
        <span className={`text-[10px] ${state.ok ? 'text-emerald-700' : 'text-rose-600'}`}>
          {state.message}
        </span>
      )}
    </form>
  );
}
