'use client';

import { useActionState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { initialFormState } from '@/lib/form-state';
import { generateActivationAsaasBoletoAction } from '@/app/painel/consumidores/activation-asaas-boleto-action';

type Props = {
  readonly chargeId: string;
  readonly asaasChargeId?: string | null;
  readonly asaasInvoiceUrl?: string | null;
  readonly canGenerate: boolean;
};

function isSafeHttpsUrl(value: string | null | undefined): value is string {
  return typeof value === 'string' && value.startsWith('https://');
}

/**
 * Ação de emissão/abertura do boleto Asaas global na 1ª licença.
 * Mantida ao lado de `Informar Pagamento do Boleto` durante a testagem.
 */
export function GenerateAsaasBoletoButton({
  chargeId,
  asaasChargeId,
  asaasInvoiceUrl,
  canGenerate,
}: Props) {
  const [state, formAction, pending] = useActionState(
    generateActivationAsaasBoletoAction,
    initialFormState,
  );

  if (isSafeHttpsUrl(asaasInvoiceUrl)) {
    return (
      <a
        href={asaasInvoiceUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-8 items-center rounded-md border border-[var(--status-active-border)] bg-[var(--status-active-surface)] px-3 text-xs font-semibold text-[var(--status-active-text)] hover:opacity-90"
      >
        Abrir Boleto Asaas
      </a>
    );
  }

  if (asaasChargeId) {
    return (
      <span className="inline-flex h-8 items-center rounded-md border border-[var(--border-default)] bg-[var(--surface-inset)] px-2.5 text-xs font-medium text-[var(--text-secondary)]">
        Boleto Asaas gerado
      </span>
    );
  }

  if (!canGenerate) return null;

  return (
    <form action={formAction} className="flex flex-col items-end gap-1">
      <input type="hidden" name="chargeId" value={chargeId} />
      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        {pending ? 'Gerando…' : 'Gerar Boleto via Asaas'}
      </Button>
      <FormFeedback ok={state.ok} message={state.message} />
    </form>
  );
}
