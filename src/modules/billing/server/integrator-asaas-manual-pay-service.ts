import { z } from 'zod';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import { isRecordNotFoundError } from '@/server/persistence-errors';
import type { Session } from '@/server/session';
import { assertIntegratorScope } from '@/modules/billing/server/integrator-scope';
import { cancelRemoteAsaasCharge } from './integrator-asaas-cancel-guard';
import { applySyncedPaymentStatus } from './integrator-asaas-sync-apply';

const manualPaySchema = z.object({
  chargeId: z.string().uuid('Cobrança inválida.'),
  method: z.enum(['DINHEIRO', 'PIX_DIRETO', 'TRANSFERENCIA', 'OUTRO']),
  reason: z.string().trim().min(3, 'Informe o motivo da baixa manual.').max(500),
  forceManualOverride: z.boolean().optional(),
});

export type ManualPayResult = {
  readonly settledVia: 'MANUAL' | 'ASAAS_SYNC';
  readonly message: string;
};

/** Baixa manual de parcela `INTEGRADOR_ASAAS` (taxa R$ 0,00, `confirmedBy: null`). */
export async function markIntegratorAsaasChargePaidManually(
  session: Session,
  rawInput: unknown,
): Promise<ManualPayResult> {
  assertAuthorized(session, 'billing:manage');
  assertIntegratorScope(session);
  const parsed = manualPaySchema.safeParse(rawInput);
  if (!parsed.success) throw new ValidationError('Dados inválidos para baixa manual.', parsed.error.flatten().fieldErrors);
  const input = parsed.data;

  const loaded = await executeTenantTransaction(session, 'billing:manage', async (tx) => {
    const [charge, asaasAccount] = await Promise.all([
      tx.charge.findFirst({
        where: { id: input.chargeId, organizationId: session.organizationId, channel: 'INTEGRADOR_ASAAS', deletedAt: null },
        select: { id: true, status: true, asaasChargeId: true },
      }),
      tx.integratorAsaasAccount.findUnique({ where: { organizationId: session.organizationId } }),
    ]);
    return { charge, asaasAccount };
  });
  if (!loaded.charge) throw new NotFoundError('Parcela não encontrada.');
  if (loaded.charge.status !== 'EMITIDA' && loaded.charge.status !== 'VENCIDA') throw new ConflictError('Parcela não está em aberto.');

  const now = new Date();
  let remoteCancelState: string = 'NOT_APPLICABLE';
  if (loaded.charge.asaasChargeId && loaded.asaasAccount?.apiKeyEncrypted && loaded.asaasAccount.status === 'CONNECTED') {
    const outcome = await cancelRemoteAsaasCharge({
      environment: loaded.asaasAccount.environment,
      apiKeyEncrypted: loaded.asaasAccount.apiKeyEncrypted,
      asaasChargeId: loaded.charge.asaasChargeId,
    });
    remoteCancelState = outcome.kind;
    if (outcome.kind === 'ALREADY_PAID') {
      await applySyncedPaymentStatus({ organizationId: session.organizationId, chargeId: loaded.charge.id, payment: outcome.payment, now });
      return { settledVia: 'ASAAS_SYNC', message: 'O cliente acabou de pagar este link no Asaas — baixa registrada como pagamento Asaas.' };
    }
    if (outcome.kind !== 'CANCELLED' && !(input.forceManualOverride && input.reason.length >= 10)) {
      throw new ConflictError('Não foi possível cancelar a cobrança no Asaas. Cancele lá antes ou envie override com justificativa (mín. 10 caracteres).');
    }
  }

  await executeTenantTransaction(session, 'billing:manage', async (tx) => {
    try {
      await tx.charge.update({
        where: { id: loaded.charge!.id, organizationId: session.organizationId, status: { in: ['EMITIDA', 'VENCIDA'] } },
        data: { status: 'PAGA', paidAt: now, settlementSource: 'MANUAL', manualPaymentMethod: input.method, confirmationReason: input.reason, confirmedBy: null, lastSyncedAt: now },
      });
    } catch (error) {
      if (isRecordNotFoundError(error)) throw new ConflictError('Parcela já foi quitada ou cancelada concorrentemente.');
      throw error;
    }
    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'MANUAL_PAY_INTEGRADOR_ASAAS_CHARGE', entityType: 'Charge', entityId: loaded.charge!.id,
      before: { status: loaded.charge!.status },
      after: { status: 'PAGA', settlementSource: 'MANUAL', method: input.method, reason: input.reason, remoteCancelState, forceManualOverride: Boolean(input.forceManualOverride) },
    });
  });

  return { settledVia: 'MANUAL', message: 'Baixa manual registrada (taxa operacional zero).' };
}
