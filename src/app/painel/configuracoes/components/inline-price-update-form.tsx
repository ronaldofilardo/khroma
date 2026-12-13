'use client';

import { useActionState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { createLicensePriceAction } from '@/app/painel/configuracoes/actions/price-actions';
import { initialFormState } from '@/lib/form-state';
import { getTodayIsoDate } from '@/lib/format';
import type { PriceDto } from '@/app/painel/configuracoes/dto';

export function InlinePriceUpdateForm({
  productId,
  currentPrice,
}: {
  readonly productId: string;
  readonly currentPrice?: PriceDto;
}) {
  const [state, formAction, pending] = useActionState(createLicensePriceAction, initialFormState);

  return (
    <form action={formAction} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="productId" value={productId} />
      <input
        name="amount"
        required
        inputMode="decimal"
        placeholder={currentPrice ? String(currentPrice.amount) : 'Ex: 99,00'}
        className="w-24 rounded border px-2 py-1 text-xs font-semibold text-[var(--color-text-primary)]"
      />
      <input
        name="validFrom"
        type="date"
        required
        defaultValue={getTodayIsoDate()}
        className="rounded border px-2 py-1 text-xs text-[var(--color-text-primary)]"
      />
      <Button type="submit" size="sm" disabled={pending} className="text-xs">
        {pending ? 'Salvando…' : 'Atualizar Preço'}
      </Button>
      {state.message && (
        <span className={`text-[11px] font-medium ${state.ok ? 'text-[var(--status-active-text)]' : 'text-[var(--status-danger-text)]'}`}>
          {state.message}
        </span>
      )}
    </form>
  );
}
