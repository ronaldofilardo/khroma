import type { Session } from '@/server/session';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import { distributionLineIdInputSchema } from '@/modules/distribution/types';
import {
  getLinePaymentBlockReason,
  resolveAggregateRunStatus,
  type LineStatus,
} from '@/modules/distribution/domain/distribution-line-invoice-rules';
import type { DistributionActor } from '@/modules/distribution/domain/distribution-types';
import { assertSupportScope } from './distribution-scope-guard';

/** Marca pagamento individual de uma linha após NF validada e sincroniza o status do lote. */
export async function markDistributionLinePaid(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'distribution:manage');
  assertSupportScope(session);

  const parsed = distributionLineIdInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos da linha.', parsed.error.flatten().fieldErrors);
  }

  return executeTenantTransaction(session, 'distribution:manage', async (tx) => {
    const line = await tx.distributionLine.findUnique({
      where: { id: parsed.data.lineId },
      select: { id: true, runId: true, actor: true, status: true, invoiceStatus: true, paidAt: true },
    });
    if (line === null) throw new NotFoundError('Linha de distribuição não encontrada.');

    const blockReason = getLinePaymentBlockReason({
      actor: line.actor as DistributionActor,
      status: line.status as LineStatus,
      invoiceStatus: line.invoiceStatus,
    });
    if (blockReason !== null) throw new ConflictError(blockReason);

    const now = new Date();
    const updated = await tx.distributionLine.update({
      where: { id: line.id },
      data: { status: 'PAGO', paidAt: now, updatedBy: session.userId },
    });

    const siblingLines = await tx.distributionLine.findMany({
      where: { runId: line.runId },
      select: { status: true },
    });
    const runStatus = resolveAggregateRunStatus(
      siblingLines.map((entry) => entry.status as LineStatus),
    );
    await tx.distributionRun.update({
      where: { id: line.runId },
      data: {
        status: runStatus,
        ...(runStatus === 'PAGO' ? { paidAt: now } : {}),
        updatedBy: session.userId,
      },
    });

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'MARK_DISTRIBUTION_LINE_PAID',
      entityType: 'DistributionLine',
      entityId: line.id,
      before: { status: line.status, paidAt: line.paidAt },
      after: { status: 'PAGO', paidAt: now, runStatus },
    });

    return updated;
  });
}
