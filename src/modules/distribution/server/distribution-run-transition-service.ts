import type { Session } from '@/server/session';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import { isRecordNotFoundError } from '@/server/persistence-errors';
import {
  getTransitionError,
  type DistributionActor,
} from '@/modules/distribution/domain/distribution-rules';
import {
  getLinePaymentBlockReason,
  type LineStatus,
} from '@/modules/distribution/domain/distribution-line-invoice-rules';
import { distributionRunIdInputSchema } from '@/modules/distribution/types';
import { assertSupportScope } from './distribution-scope-guard';
import { toNumber, type RunStatus } from './distribution-apuration-types';

/** Q-12: transferência manual → PAGO (e todas as linhas junto, exigindo NFs validadas). */
export async function markDistributionRunPaid(session: Session, rawInput: unknown) {
  return transitionRun(session, rawInput, 'PAGO');
}

/** Q-12: conciliação depois do pagamento → CONCILIADO. */
export async function reconcileDistributionRun(session: Session, rawInput: unknown) {
  return transitionRun(session, rawInput, 'CONCILIADO');
}

async function transitionRun(session: Session, rawInput: unknown, target: RunStatus) {
  assertAuthorized(session, 'distribution:manage');
  assertSupportScope(session);

  const parsed = distributionRunIdInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos do lote.', parsed.error.flatten().fieldErrors);
  }

  return executeTenantTransaction(session, 'distribution:manage', async (tx) => {
    const run = await tx.distributionRun.findUnique({
      where: { id: parsed.data.runId },
      include: {
        lines: { select: { id: true, actor: true, status: true, invoiceStatus: true, amount: true } },
      },
    });
    if (run === null) throw new NotFoundError('Lote de distribuição não encontrado.');

    const from = run.status as RunStatus;
    const error = getTransitionError(from, target);
    if (error !== null) throw new ConflictError(error);

    if (target === 'PAGO') {
      for (const line of run.lines) {
        if (line.status !== 'PREVISTO') continue;
        const blockReason = getLinePaymentBlockReason({
          actor: line.actor as DistributionActor,
          status: line.status as LineStatus,
          invoiceStatus: line.invoiceStatus,
        });
        if (blockReason !== null) throw new ConflictError(blockReason);
      }
    }

    const now = new Date();
    let updated;
    try {
      updated = await tx.distributionRun.update({
        where: { id: run.id, status: from },
        data: {
          status: target,
          paidAt: target === 'PAGO' ? now : run.paidAt,
          reconciledAt: target === 'CONCILIADO' ? now : run.reconciledAt,
        },
      });
    } catch (err) {
      if (isRecordNotFoundError(err)) {
        throw new ConflictError('Lote já alterado concorrentemente.');
      }
      throw err;
    }
    await tx.distributionLine.updateMany({
      where: { runId: run.id, status: from },
      data: target === 'PAGO' ? { status: target, paidAt: now } : { status: target },
    });

    await recordAudit(tx, session.userId, session.organizationId, {
      action: target === 'PAGO' ? 'MARK_DISTRIBUTION_PAID' : 'RECONCILE_DISTRIBUTION_RUN',
      entityType: 'DistributionRun',
      entityId: run.id,
      before: { status: from, paidAt: run.paidAt, reconciledAt: run.reconciledAt },
      after: {
        status: updated.status, paidAt: updated.paidAt, reconciledAt: updated.reconciledAt,
        period: run.period, productCode: run.productCode,
        baseAmount: toNumber(run.baseAmount), lineCount: run.lines.length,
      },
    });

    return { id: run.id, status: updated.status, period: run.period, productCode: run.productCode };
  });
}
