'use client';

import { useActionState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { approveParticipationAction } from '@/app/painel/configuracoes/actions/participation-actions';
import { initialFormState } from '@/lib/form-state';

export function ApproveInlineButton({ participationId }: { readonly participationId: string }) {
  const [state, formAction, pending] = useActionState(approveParticipationAction, initialFormState);

  return (
    <form action={formAction} className="inline-flex items-center gap-1">
      <input type="hidden" name="participationId" value={participationId} />
      <Button
        type="submit"
        size="sm"
        disabled={pending}
        className="text-[11px] bg-[var(--accent-brand)] hover:bg-[var(--accent-brand-hover)] text-[var(--accent-brand-contrast)] px-2 py-0.5"
      >
        {pending ? '…' : 'Aprovar'}
      </Button>
      {state.message && (
        <span className={`text-[10px] ${state.ok ? 'text-[var(--status-active-text)]' : 'text-[var(--status-danger-text)] font-medium'}`}>
          {state.message}
        </span>
      )}
    </form>
  );
}
