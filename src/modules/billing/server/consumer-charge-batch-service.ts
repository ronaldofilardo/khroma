import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { assertIntegratorScope } from '@/modules/billing/server/integrator-scope';
import { resolveChargeChannel } from '@/modules/billing/server/faturable';
import { getOperationalFee, sumAmounts } from '@/modules/billing/domain/billing-rules';
import { generateBatchConsumerChargesInputSchema } from '@/modules/billing/types';
import { canSimulateAsaasBoleto } from './asaas-charge-creator';
import { emitAsaasBoletosForBatchCharges } from './consumer-charge-asaas-emitter';
import { generateChargeForAccount } from './charge-batch-account-service';

/** Geração de cobranças em lote com emissão Asaas fora da transação (R-40). */
export async function generateBatchConsumerCharges(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'billing:manage');
  assertIntegratorScope(session);

  const parsed = generateBatchConsumerChargesInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Período inválido para lote.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  const batchResult = await executeTenantTransaction(session, 'billing:manage', async (tx) => {
    const now = new Date();
    const organization = await tx.organization.findUnique({
      where: { id: session.organizationId },
      select: { paymentFlow: true, managerId: true },
    });
    const channel = resolveChargeChannel(organization?.paymentFlow ?? null);
    const fee = getOperationalFee(channel);
    const accounts = await tx.consumerAccount.findMany({
      where: { organizationId: session.organizationId, deletedAt: null },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, dueDay: true },
    });

    const generated: Array<{ id: string; accountName: string; totalAmount: number }> = [];
    const skipped: Array<{ accountName: string; reason: string }> = [];
    for (const account of accounts) {
      const outcome = await generateChargeForAccount(tx, session, account, input.period, organization?.managerId ?? null, channel, fee, now);
      if (outcome.ok) generated.push(outcome.charge);
      else skipped.push({ accountName: account.name, reason: outcome.reason });
    }

    const totalAmount = sumAmounts(generated.map((entry) => entry.totalAmount));
    if (generated.length > 0) {
      await recordAudit(tx, session.userId, session.organizationId, {
        action: 'GENERATE_BATCH_CONSUMER_CHARGES', entityType: 'Charge', entityId: session.organizationId,
        after: { period: input.period, generatedCount: generated.length, skippedCount: skipped.length, totalAmount },
      });
    }
    return {
      channel,
      summary: {
        period: input.period, generatedCount: generated.length, skippedCount: skipped.length,
        totalAmount, generated, skipped,
      },
    };
  });

  if (batchResult.channel === 'ASAAS' && !canSimulateAsaasBoleto() && batchResult.summary.generated.length > 0) {
    await emitAsaasBoletosForBatchCharges(
      session.organizationId,
      batchResult.summary.generated.map((entry) => entry.id),
    );
  }
  return batchResult.summary;
}
