'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { failureFormState, successFormState, type FormState } from '@/lib/form-state';
import {
  cancelCharge,
  generateBatchConsumerCharges,
  generateConsumerCharge,
  markOwnChargePaid,
} from '@/modules/billing/server/consumer-charge-service';
import {
  emitClosingReport,
  generateClosingReport,
} from '@/modules/billing/server/closing-report-service';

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
    return successFormState('Pagamento registrado. Acesso liberado quando aplicável.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}

export async function generateClosingReportAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    await generateClosingReport(session, { period: String(formData.get('period') ?? '') });

    revalidatePath('/painel', 'layout');
    return successFormState('Fechamento gerado: retrato das licenças ligadas e taxas do período.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}

export async function emitClosingReportAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const session = await authenticateRequest();

    await emitClosingReport(session, { reportId: String(formData.get('reportId') ?? '') });

    revalidatePath('/painel', 'layout');
    return successFormState('Cobrança do relatório emitida com vencimento em 10 dias.');
  } catch (error) {
    return failureFormState(error, formData);
  }
}
