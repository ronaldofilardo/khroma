'use client';

import { useActionState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import {
  cancelChargeAction,
  markOwnChargePaidAction,
  reportActivationPaymentAction,
} from '@/app/painel/financeiro/actions';
import { initialFormState } from '@/lib/form-state';
import type { ChargeDto } from '@/app/painel/financeiro/dto';
import { AsaasChargeLinkButton } from './asaas-charge-link-button';
import { AsaasManualPayModal } from './asaas-manual-pay-modal';

export function CancelButton({ chargeId }: { readonly chargeId: string }) {
  const [state, formAction, pending] = useActionState(cancelChargeAction, initialFormState);

  return (
    <form action={formAction} className="flex flex-col items-end gap-1">
      <input type="hidden" name="chargeId" value={chargeId} />
      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        {pending ? 'Cancelando…' : 'Cancelar'}
      </Button>
      <FormFeedback ok={state.ok} message={state.message} />
    </form>
  );
}

export function MarkPaidButton({ chargeId }: { readonly chargeId: string }) {
  const [state, formAction, pending] = useActionState(markOwnChargePaidAction, initialFormState);

  return (
    <form action={formAction} className="flex flex-col items-end gap-1">
      <input type="hidden" name="chargeId" value={chargeId} />
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? 'Registrando…' : 'Registrar pagamento'}
      </Button>
      <FormFeedback ok={state.ok} message={state.message} />
    </form>
  );
}

/** Etapa 3 do fluxo manual da 1ª licença: relata o pagamento ao SUPORTE. */
export function ReportPaymentButton({ chargeId }: { readonly chargeId: string }) {
  const [state, formAction, pending] = useActionState(
    reportActivationPaymentAction,
    initialFormState,
  );

  return (
    <form action={formAction} className="flex flex-col items-end gap-1">
      <input type="hidden" name="chargeId" value={chargeId} />
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? 'Informando…' : 'Informar pagamento'}
      </Button>
      <FormFeedback ok={state.ok} message={state.message} />
    </form>
  );
}

/** Ações do integrador sobre a cobrança, conforme a etapa do fluxo manual. */
export function ChargeActions({
  charge,
  canManage,
}: {
  readonly charge: ChargeDto;
  readonly canManage: boolean;
}) {
  const open = charge.status === 'EMITIDA' || charge.status === 'VENCIDA';
  if (charge.channel === 'INTEGRADOR_ASAAS') {
    return (
      <div className="flex flex-wrap items-center justify-end gap-2">
        <AsaasChargeLinkButton charge={charge} canManage={canManage} />
        {canManage && open && <AsaasManualPayModal chargeId={charge.id} />}
      </div>
    );
  }
  if (!canManage) return null;

  return (
    <>
      {charge.canReportPayment && <ReportPaymentButton chargeId={charge.id} />}
      {charge.canMarkPaid && charge.channel === 'OWN' && <MarkPaidButton chargeId={charge.id} />}
      {open && <CancelButton chargeId={charge.id} />}
    </>
  );
}
