'use client';

import type { FC } from 'react';
import { useActionState } from 'react';
import { Label } from '@/design-system/typography/label';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { initialFormState } from '@/lib/form-state';
import { updateDueDayAction } from '@/app/painel/consumidores/consumer-account-actions';
import type { AccountDto } from '@/app/painel/consumidores/dto';
import { DUE_DAY_OPTIONS } from '@/app/painel/consumidores/utils/formatters';

interface DueDaySelectorProps {
  readonly account: AccountDto;
}

export const DueDaySelector: FC<DueDaySelectorProps> = ({ account }) => {
  const [state, formAction, pending] = useActionState(updateDueDayAction, initialFormState);

  return (
    <form action={formAction} className="flex items-end gap-2">
      <input type="hidden" name="consumerAccountId" value={account.id} />
      <div>
        <Label htmlFor={`due-${account.id}`}>Vencimento</Label>
        <select
          id={`due-${account.id}`}
          name="dueDay"
          required
          key={`due:${account.id}:${state.ok ? 'ok' : state.message.length > 0 ? 'err' : 'init'}`}
          defaultValue={String(account.dueDay)}
          className="w-32 rounded border border-[var(--border-default)] bg-[var(--surface-card)] px-3 py-1.5 text-sm text-[var(--text-primary)]"
        >
          {DUE_DAY_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        {pending ? 'Salvando…' : 'Salvar'}
      </Button>
      <FormFeedback ok={state.ok} message={state.message} />
    </form>
  );
};