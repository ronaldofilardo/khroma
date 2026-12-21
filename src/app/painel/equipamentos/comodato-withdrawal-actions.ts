'use server';

import { revalidatePath } from 'next/cache';
import { authenticateRequest } from '@/server/authenticate';
import { AppError } from '@/server/errors';
import type { FormState } from '@/lib/form-state';
import { startComodatoWithdrawal } from '@/modules/billing/server/comodato-withdrawal-service';
import { resolveWithdrawalAsReturned } from '@/modules/billing/server/comodato-withdrawal-resolution-service';
import { resolveWithdrawalAsReinstalled } from '@/modules/billing/server/comodato-withdrawal-reinstall-service';
import { applyWithdrawalPenalty } from '@/modules/billing/server/comodato-withdrawal-penalty-service';

async function runWithdrawalAction(
  executor: () => Promise<unknown>,
  successMessage: string,
): Promise<FormState> {
  try {
    await executor();
    revalidatePath('/painel/equipamentos');
    revalidatePath('/painel/faturamento');
    return { ok: true, message: successMessage };
  } catch (error) {
    if (error instanceof AppError) return { ok: false, message: error.message };
    return { ok: false, message: 'Não foi possível concluir a operação de retirada.' };
  }
}

export async function startComodatoWithdrawalAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await authenticateRequest();
  return runWithdrawalAction(
    () =>
      startComodatoWithdrawal(session, {
        inventoryId: String(formData.get('inventoryId') ?? ''),
        reason: String(formData.get('reason') ?? '').trim() || undefined,
      }),
    'Retirada registrada. Janela de 30 dias iniciada.',
  );
}

export async function resolveWithdrawalReturnAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await authenticateRequest();
  return runWithdrawalAction(
    () => resolveWithdrawalAsReturned(session, { withdrawalId: String(formData.get('withdrawalId') ?? '') }),
    'Devolução de comodato registrada.',
  );
}

export async function resolveWithdrawalReinstallAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await authenticateRequest();
  return runWithdrawalAction(
    () =>
      resolveWithdrawalAsReinstalled(session, {
        withdrawalId: String(formData.get('withdrawalId') ?? ''),
        consumerAccountId: String(formData.get('consumerAccountId') ?? ''),
        contractItemId: String(formData.get('contractItemId') ?? ''),
      }),
    'Equipamento reinstalado em novo contrato.',
  );
}

export async function applyWithdrawalPenaltyAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await authenticateRequest();
  return runWithdrawalAction(
    () =>
      applyWithdrawalPenalty(session, {
        withdrawalId: String(formData.get('withdrawalId') ?? ''),
        reason: String(formData.get('reason') ?? '').trim() || undefined,
      }),
    'Multa rescisória de 20% aplicada.',
  );
}
