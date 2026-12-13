'use client';

import { useActionState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { updateParticipationAction } from '@/app/painel/configuracoes/actions/participation-actions';
import { initialFormState } from '@/lib/form-state';
import type { ParticipationDto } from '@/app/painel/configuracoes/dto';
import { ACTOR_LABEL } from './participation-fields';
import { ApproveInlineButton } from './approve-inline-button';

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}

export function InlineParticipationRow({
  participation,
}: {
  readonly participation: ParticipationDto;
}) {
  const [state, formAction, pending] = useActionState(updateParticipationAction, initialFormState);

  return (
    <tr className="hover:bg-[var(--surface-card)]/60">
      <td className="py-2.5 font-medium text-[var(--color-text-primary)]">
        {ACTOR_LABEL[participation.actor] ?? participation.actor}
      </td>
      <td className="py-2.5 text-[var(--color-text-secondary)]">{participation.role}</td>
      <td className="py-2.5">
        <form action={formAction} className="inline-flex items-center gap-1.5">
          <input type="hidden" name="participationId" value={participation.id} />
          <span className="text-xs font-semibold text-[var(--color-text-secondary)]">R$</span>
          <input
            name="shareAmount"
            required
            inputMode="decimal"
            defaultValue={participation.shareAmount > 0 ? participation.shareAmount : ''}
            placeholder="0,00"
            className="w-20 rounded border px-1.5 py-0.5 text-right font-bold text-xs text-[var(--color-text-primary)]"
          />
          <Button
            type="submit"
            size="sm"
            variant="outline"
            disabled={pending}
            className="text-[11px] px-2 py-0.5"
          >
            {pending ? '…' : 'Salvar'}
          </Button>
          {state.message && (
            <span className={`text-[10px] ${state.ok ? 'text-[var(--status-active-text)]' : 'text-[var(--status-danger-text)]'}`}>
              {state.message}
            </span>
          )}
        </form>
      </td>
      <td className="py-2.5 text-[var(--color-text-secondary)]">
        {formatDate(participation.validFrom)} →{' '}
        {participation.validTo === null ? 'aberta' : formatDate(participation.validTo)}
      </td>
      <td className="py-2.5">
        <span
          className={
            participation.usable
              ? 'rounded bg-[var(--status-active-surface)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--status-active-text)]'
              : participation.status === 'APROVADA'
                ? 'rounded bg-[var(--surface-inset)] px-1.5 py-0.5 text-[11px] text-[var(--color-text-primary)]'
                : 'rounded bg-[var(--status-pending-surface)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--status-pending-text)]'
          }
        >
          {participation.usable
            ? 'Em uso'
            : participation.status === 'APROVADA'
              ? 'Encerrada'
              : 'Rascunho'}
        </span>
      </td>
      <td className="py-2.5 text-right">
        {participation.status === 'RASCUNHO' && (
          <ApproveInlineButton participationId={participation.id} />
        )}
      </td>
    </tr>
  );
}
