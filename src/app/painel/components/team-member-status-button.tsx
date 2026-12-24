'use client';

import { useActionState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { initialFormState } from '@/lib/form-state';
import { setTeamMemberStatusAction } from '@/app/painel/actions';

type StatusButtonProps = {
  readonly userId: string;
  readonly currentStatus?: string;
};

/** Controle inline para suspender, reativar ou desligar um membro individual da equipe. */
export function TeamMemberStatusButton({ userId, currentStatus = 'ACTIVE' }: StatusButtonProps) {
  const [state, action, pending] = useActionState(setTeamMemberStatusAction, initialFormState);
  const isActive = currentStatus === 'ACTIVE';

  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="userId" value={userId} />
      <Button
        type="submit"
        name="status"
        value={isActive ? 'SUSPENDED' : 'ACTIVE'}
        size="sm"
        variant="outline"
        disabled={pending}
      >
        {isActive ? 'Suspender' : 'Reativar'}
      </Button>
      {currentStatus !== 'DEPARTED' && (
        <Button
          type="submit"
          name="status"
          value="DEPARTED"
          size="sm"
          variant="outline"
          disabled={pending}
        >
          Desligar
        </Button>
      )}
      <FormFeedback ok={state.ok} message={state.message} />
    </form>
  );
}
