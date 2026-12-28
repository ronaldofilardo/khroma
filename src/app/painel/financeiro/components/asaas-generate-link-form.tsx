'use client';

import { useActionState, useState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import type { AccountOptionDto } from '@/app/painel/financeiro/dto';
import {
  generateIntegratorAsaasLinkAction,
  type AsaasLinkActionState,
} from '@/app/painel/financeiro/integrator-asaas-charge-actions';
import { Heading } from '@/design-system/typography/heading';

const initialState: AsaasLinkActionState = { ok: false, message: '', invoiceUrl: null, whatsappMessage: null };

function currentPeriod(): string {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function AsaasGenerateLinkForm({ accounts }: { readonly accounts: readonly AccountOptionDto[] }) {
  const [state, action, pending] = useActionState(generateIntegratorAsaasLinkAction, initialState);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!state.whatsappMessage) return;
    await navigator.clipboard.writeText(state.whatsappMessage);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <section className="rounded-[var(--radius-lg)] border border-[var(--color-border-strong)] bg-[var(--color-surface-subtle)] p-4 text-xs">
      <Heading as="h3" variant="card">Gerar link de parcela no seu Asaas</Heading>
      <p className="mt-0.5 text-[var(--text-secondary)]">
        Escolha o cliente e a competência (mês corrente ou atrasado). O cliente escolhe Pix, boleto ou cartão na página do Asaas.
      </p>
      <form action={action} className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-4 sm:items-end">
        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className="font-medium">Cliente</span>
          <select name="consumerAccountId" required className="rounded-[var(--radius-sm)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-2 py-2 text-xs">
            <option value="">Selecione o cliente…</option>
            {accounts.map((acc) => <option key={acc.id} value={acc.id}>{acc.name}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-medium">Competência</span>
          <input name="period" type="month" required defaultValue={currentPeriod()} max={currentPeriod()} className="rounded-[var(--radius-sm)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-2 py-2 text-xs" />
        </label>
        <Button type="submit" size="sm" disabled={pending}>{pending ? 'Gerando…' : 'Gerar link Asaas'}</Button>
      </form>
      <FormFeedback ok={state.ok} message={state.message} />
      {state.invoiceUrl && state.whatsappMessage && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button type="button" size="sm" variant="outline" onClick={handleCopy}>{copied ? 'Copiado!' : 'Copiar mensagem'}</Button>
          <a href={`https://wa.me/?text=${encodeURIComponent(state.whatsappMessage)}`} target="_blank" rel="noreferrer" className="rounded-[var(--radius-sm)] border border-[var(--color-border-strong)] px-3 py-1.5 font-semibold text-[var(--accent-brand-text)]">
            Enviar no WhatsApp
          </a>
          <a href={state.invoiceUrl} target="_blank" rel="noreferrer" className="underline">Abrir link</a>
        </div>
      )}
    </section>
  );
}
