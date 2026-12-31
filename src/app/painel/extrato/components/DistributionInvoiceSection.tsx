'use client';

import { useState, useTransition } from 'react';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { submitGestorDistributionInvoiceAction } from '@/modules/distribution/server/gestor-distribution-invoice-action';
import type { GestorDistributionInvoiceDto } from '@/modules/distribution/server/gestor-distribution-invoice-service';

const formatMoney = (amount: number) => amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const INPUT_CLASS = 'rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3 py-2 text-xs';

export function DistributionInvoiceSection({ invoices }: { readonly invoices: readonly GestorDistributionInvoiceDto[] }) {
  const [period, setPeriod] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [invoiceAmount, setInvoiceAmount] = useState('');
  const [feedback, setFeedback] = useState<{ readonly ok: boolean; readonly text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const result = await submitGestorDistributionInvoiceAction({ period, invoiceNumber, invoiceAmount });
      if (result.ok) {
        setFeedback({ ok: true, text: 'Nota fiscal enviada para validação do Suporte.' });
        setInvoiceNumber('');
        setInvoiceAmount('');
      } else {
        setFeedback({ ok: false, text: result.message });
      }
    });
  }

  return (
    <section className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-5">
      <Heading as="h2" variant="h3" className="mb-1">Notas Fiscais de Repasse</Heading>
      <Text tone="secondary" className="mb-4 text-xs">
        Envie a Nota Fiscal referente aos seus repasses mensais para conferência pelo SUPORTE.
      </Text>

      <form onSubmit={handleSubmit} className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-4">
        <input required placeholder="Período (AAAA-MM)" pattern="\d{4}-(0[1-9]|1[0-2])" value={period} onChange={(ev) => setPeriod(ev.target.value)} className={INPUT_CLASS} />
        <input required placeholder="Nº da Nota Fiscal" maxLength={80} value={invoiceNumber} onChange={(ev) => setInvoiceNumber(ev.target.value)} className={INPUT_CLASS} />
        <input required placeholder="Valor (ex.: 1500,00)" value={invoiceAmount} onChange={(ev) => setInvoiceAmount(ev.target.value)} className={INPUT_CLASS} />
        <button type="submit" disabled={isPending} className="rounded-[var(--radius-md)] bg-[var(--accent-brand)] px-4 py-2 text-xs font-semibold text-white disabled:opacity-60">
          {isPending ? 'Enviando...' : 'Enviar NF'}
        </button>
      </form>

      {feedback && (
        <p className={`mb-4 text-xs font-medium ${feedback.ok ? 'text-[var(--status-active-text)]' : 'text-[var(--status-danger-text)]'}`}>
          {feedback.text}
        </p>
      )}

      {invoices.length === 0 ? (
        <Text tone="secondary" className="text-xs">Nenhuma Nota Fiscal enviada até o momento.</Text>
      ) : (
        <ul className="divide-y divide-[var(--color-border-subtle)] text-xs">
          {invoices.map((inv) => (
            <li key={inv.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <div>
                <span className="font-semibold">NF {inv.invoiceNumber}</span>
                <span className="ml-2 text-[var(--color-text-secondary)]">{inv.period}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="tabular-nums font-medium">{formatMoney(inv.invoiceAmount)}</span>
                <span className={`rounded px-2 py-0.5 font-semibold ${inv.validatedAt ? 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]' : 'bg-[var(--status-pending-surface)] text-[var(--status-pending-text)]'}`}>
                  {inv.validatedAt ? 'Validada' : 'Aguardando validação'}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
