'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import { generateConsumerCharge } from '@/modules/billing/server/consumer-charge-generation-service';
import { generateBatchConsumerCharges } from '@/modules/billing/server/consumer-charge-batch-service';
import { cancelCharge } from '@/modules/billing/server/consumer-charge-lifecycle-service';
import { markOwnChargePaid } from '@/modules/billing/server/consumer-charge-mark-paid-service';
import { reportActivationPayment } from '@/modules/billing/server/report-activation-payment-service';

/**
 * Server Actions do painel financeiro do Integrador (Sprints E e F).
 * Mesmo contrato de F6: falha vira `FormState` amigável com valores
 * preservados; sucesso limpa o formulário. `revalidatePath('/painel', 'layout')`.
 */

export async function generateConsumerChargeAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    await generateConsumerCharge(session, {
      consumerAccountId: String(formData.get('consumerAccountId') ?? ''),
      period: String(formData.get('period') ?? ''),
    });

    revalidatePath('/painel', 'layout');
    return successFormState('Cobrança gerada com sucesso.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}

export async function generateBatchConsumerChargesAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    const result = await generateBatchConsumerCharges(session, {
      period: String(formData.get('period') ?? ''),
    });

    revalidatePath('/painel', 'layout');
    revalidatePath('/painel/financeiro');
    const totalFormatted = result.totalAmount.toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    });
    const skippedText = result.skippedCount > 0 ? ` (${result.skippedCount} conta(s) ignoradas/sem itens)` : '';
    return successFormState(
      `Lote ${result.period} concluído: ${result.generatedCount} cobrança(s) emitida(s) (Total: ${totalFormatted})${skippedText}.`,
    );
  } catch (error) {
    return failureFormState(error, formData);
  }
}

export async function cancelChargeAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    await cancelCharge(session, { chargeId: String(formData.get('chargeId') ?? '') });

    revalidatePath('/painel', 'layout');
    return successFormState('Cobrança cancelada (nenhuma taxa foi gerada).');
  } catch (error) {
    return failureFormState(error, formData);
  }
}

export async function markOwnChargePaidAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    await markOwnChargePaid(session, { chargeId: String(formData.get('chargeId') ?? '') });

    revalidatePath('/painel', 'layout');
    return successFormState(
      'Pagamento registrado. Desbloqueio aplicado quando não houver outras cobranças em aberto.',
    );
  } catch (error) {
    return failureFormState(error, formData);
  }
}

/** Etapa 3 do fluxo manual: o integrador relata o recebimento do boleto. */
export async function reportActivationPaymentAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    await reportActivationPayment(session, { chargeId: String(formData.get('chargeId') ?? '') });

    revalidatePath('/painel', 'layout');
    return successFormState('Pagamento informado. O SUPORTE confirmará a liberação da licença.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}

