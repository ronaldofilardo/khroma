import { z } from 'zod';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import { isRecordNotFoundError } from '@/server/persistence-errors';
import { decryptField } from '@/lib/encrypt';
import type { Session } from '@/server/session';
import { assertIntegratorScope } from '@/modules/billing/server/integrator-scope';
import { deletePayment, getPayment } from './integrator-asaas-payment-client';
import { applySyncedPaymentStatus, isAsaasPaidStatus } from './integrator-asaas-sync-apply';

const manualPaySchema = z.object({
  chargeId: z.string().uuid('Cobrança inválida.'),
  method: z.enum(['DINHEIRO', 'PIX_DIRETO', 'TRANSFERENCIA', 'OUTRO']),
  reason: z.string().trim().min(3, 'Informe o motivo da baixa manual.').max(500),
});

export type ManualPayResult = {
  readonly settledVia: 'MANUAL' | 'ASAAS_SYNC';
  readonly message: string;
};

/**
 * Baixa manual de parcela `INTEGRADOR_ASAAS` (taxa R$ 0,00, `confirmedBy: null`).
 * Tenta cancelar a cobrança no Asaas fora da transação; se o cliente acabou de
 * pagar lá, converte automaticamente em quitação `ASAAS_SYNC`.
 */
export async function markIntegratorAsaasChargePaidManually(
  session: Session,
  rawInput: unknown,
): Promise<ManualPayResult> {
  assertAuthorized(session, 'billing:manage');
  assertIntegratorScope(session);
  const parsed = manualPaySchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para baixa manual.', parsed.error.flatten().fieldErrors);
  }

  const loaded = await executeTenantTransaction(session, 'billing:manage', async (tx) => {
    const charge = await tx.charge.findFirst({
      where: {
        id: parsed.data.chargeId,
        organizationId: session.organizationId,
        channel: 'INTEGRADOR_ASAAS',
        deletedAt: null,
      },
      select: { id: true, status: true, asaasChargeId: true },
    });
    const asaasAccount = await tx.integratorAsaasAccount.findUnique({
      where: { organizationId: session.organizationId },
    });
    return { charge, asaasAccount };
  });

  if (!loaded.charge) throw new NotFoundError('Parcela não encontrada.');
  if (loaded.charge.status !== 'EMITIDA' && loaded.charge.status !== 'VENCIDA') {
    throw new ConflictError('Parcela não está em aberto.');
  }

  const now = new Date();
  if (loaded.charge.asaasChargeId && loaded.asaasAccount?.apiKeyEncrypted && loaded.asaasAccount.status === 'CONNECTED') {
    const apiKey = decryptField(loaded.asaasAccount.apiKeyEncrypted);
    try {
      await deletePayment(loaded.asaasAccount.environment, apiKey, loaded.charge.asaasChargeId);
    } catch {
      const remote = await getPayment(loaded.asaasAccount.environment, apiKey, loaded.charge.asaasChargeId);
      if (isAsaasPaidStatus(remote.status)) {
        await applySyncedPaymentStatus({
          organizationId: session.organizationId,
          chargeId: loaded.charge.id,
          payment: remote,
          now,
        });
        return {
          settledVia: 'ASAAS_SYNC',
          message: 'O cliente acabou de pagar este link no Asaas — baixa registrada como pagamento Asaas.',
        };
      }
    }
  }

  await executeTenantTransaction(session, 'billing:manage', async (tx) => {
    try {
      await tx.charge.update({
        where: {
          id: loaded.charge!.id,
          organizationId: session.organizationId,
          status: { in: ['EMITIDA', 'VENCIDA'] },
        },
        data: {
          status: 'PAGA', paidAt: now, settlementSource: 'MANUAL',
          manualPaymentMethod: parsed.data.method, confirmationReason: parsed.data.reason,
          confirmedBy: null, lastSyncedAt: now,
        },
      });
    } catch (error) {
      if (isRecordNotFoundError(error)) {
        throw new ConflictError('Parcela já foi quitada ou cancelada concorrentemente.');
      }
      throw error;
    }
    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'MANUAL_PAY_INTEGRADOR_ASAAS_CHARGE',
      entityType: 'Charge',
      entityId: loaded.charge!.id,
      before: { status: loaded.charge!.status },
      after: { status: 'PAGA', settlementSource: 'MANUAL', method: parsed.data.method, reason: parsed.data.reason },
    });
  });

  return { settledVia: 'MANUAL', message: 'Baixa manual registrada (taxa operacional zero).' };
}
