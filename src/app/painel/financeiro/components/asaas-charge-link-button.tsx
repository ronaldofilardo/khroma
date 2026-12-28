'use client';

import { useActionState, useState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { initialFormState } from '@/lib/form-state';
import { formatMoney } from '@/lib/format';
import type { ChargeDto } from '@/app/painel/financeiro/dto';
import {
  regenerateIntegratorAsaasLinkAction,
  syncIntegratorAsaasChargeAction,
} from '@/app/painel/financeiro/integrator-asaas-charge-actions';

export function AsaasChargeLinkButton({
  charge,
  canManage,
}: {
  readonly charge: ChargeDto;
  readonly canManage: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const [syncState, syncAction, syncing] = useActionState(syncIntegratorAsaasChargeAction, initialFormState);
  const [regenState, regenAction, regening] = useActionState(regenerateIntegratorAsaasLinkAction, initialFormState);
  const invoiceUrl = charge.asaasInvoiceUrl ?? '';
  const open = charge.status === 'EMITIDA' || charge.status === 'VENCIDA';
  const summary = charge.lines.map((line) => line.description).join(', ');
  const message = `${charge.installmentLabel ?? charge.accountName} — valor: ${formatMoney(charge.total)}.${summary ? ` Referente a: ${summary}.` : ''}\n\nPague no link:\n${invoiceUrl}`;

  const handleCopy = async () => {
    if (!invoiceUrl) return;
    await navigator.clipboard.writeText(message);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="flex flex-wrap items-center justify-end gap-1.5">
      {invoiceUrl && (
        <>
          <Button type="button" size="sm" variant="outline" onClick={handleCopy}>
            {copied ? 'Copiado!' : 'Copiar mensagem'}
          </Button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(message)}`}
            target="_blank"
            rel="noreferrer"
            className="rounded-[var(--radius-sm)] border border-[var(--color-border-strong)] px-2.5 py-1 text-xs font-semibold text-[var(--accent-brand-text)]"
          >
            WhatsApp
          </a>
        </>
      )}
      {canManage && open && (
        <>
          <form action={syncAction}>
            <input type="hidden" name="chargeId" value={charge.id} />
            <Button type="submit" size="sm" variant="outline" disabled={syncing}>
              {syncing ? 'Atualizando…' : 'Atualizar'}
            </Button>
          </form>
          <form action={regenAction}>
            <input type="hidden" name="chargeId" value={charge.id} />
            <Button type="submit" size="sm" variant="outline" disabled={regening}>
              {regening ? 'Regenerando…' : 'Regenerar'}
            </Button>
          </form>
        </>
      )}
      <FormFeedback ok={syncState.ok} message={syncState.message} />
      <FormFeedback ok={regenState.ok} message={regenState.message} />
    </div>
  );
}
