import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { assertIntegratorScope } from '@/modules/billing/server/integrator-scope';
import { resolveChargeChannel } from '@/modules/billing/server/faturable';
import { getOperationalFee, sumAmounts } from '@/modules/billing/domain/billing-rules';
import { generateBatchConsumerChargesInputSchema } from '@/modules/billing/types';
import { generateChargeForAccount } from './charge-batch-account-service';

/**
 * Geração de cobranças em lote para toda a carteira de consumidores do integrador.
 * Itera sobre todas as contas ativas com itens ligados que ainda não possuem cobrança
 * no período informado. Aplica o canal do integrador (Asaas ou Próprio) e taxas vigentes.
 */
export async function generateBatchConsumerCharges(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'billing:manage');
  assertIntegratorScope(session);

  const parsed = generateBatchConsumerChargesInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Período inválido para lote.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'billing:manage', async (tx) => {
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
      const outcome = await generateChargeForAccount(
        tx,
        session,
        account,
        input.period,
        organization?.managerId ?? null,
        channel,
        fee,
        now,
      );
      if (outcome.ok) {
        generated.push(outcome.charge);
      } else {
        skipped.push({ accountName: account.name, reason: outcome.reason });
      }
    }

    if (generated.length > 0) {
      await recordAudit(tx, session.userId, session.organizationId, {
        action: 'GENERATE_BATCH_CONSUMER_CHARGES',
        entityType: 'Charge',
        entityId: session.organizationId,
        after: {
          period: input.period,
          generatedCount: generated.length,
          skippedCount: skipped.length,
          totalAmount: sumAmounts(generated.map((generatedEntry) => generatedEntry.totalAmount)),
        },
      });
    }

    return {
      period: input.period,
      generatedCount: generated.length,
      skippedCount: skipped.length,
      totalAmount: sumAmounts(generated.map((generatedEntry) => generatedEntry.totalAmount)),
      generated,
      skipped,
    };
  });
}
