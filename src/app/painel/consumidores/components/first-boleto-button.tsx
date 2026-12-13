'use client';

import { useActionState, useEffect, useState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { initialFormState } from '@/lib/form-state';
import type { AccountDto } from '@/app/painel/consumidores/dto';
import { generateFirstBoletoAction } from '@/app/painel/consumidores/activation-boleto-actions';
import { FirstBoletoModal } from './FirstBoletoModal';

/** Botão + modal de geração do 1º boleto da conta (único ou separado). */
export function FirstBoletoButton({ account }: { readonly account: AccountDto }) {
  const [open, setOpen] = useState(false);
  const [split, setSplit] = useState(account.activationSplit);
  const [state, formAction, pending] = useActionState(generateFirstBoletoAction, initialFormState);

  useEffect(() => {
    if (!state.ok) return;
    const timer = setTimeout(() => setOpen(false), 1200);
    return () => clearTimeout(timer);
  }, [state.ok]);

  if (!account.canGenerateBoleto) return null;

  return (
    <>
      <Button
        type="button"
        size="sm"
        variant="solid"
        onClick={() => setOpen(true)}
        className="bg-[var(--accent-brand)] hover:bg-[var(--accent-brand-hover)] text-[var(--accent-brand-contrast)] font-medium"
      >
        Gerar 1º Boleto
      </Button>

      {open && (
        <FirstBoletoModal
          account={account}
          split={split}
          onSplitChange={setSplit}
          state={state}
          pending={pending}
          formAction={formAction}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
