import type { Session } from '@/server/session';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import { paySupplierGroupSchema } from '@/modules/distribution/types';
import {
  getLinePaymentBlockReason,
  resolveAggregateRunStatus,
  type LineStatus,
} from '@/modules/distribution/domain/distribution-line-invoice-rules';
import type { DistributionActor } from '@/modules/distribution/domain/distribution-types';
import { assertSupportScope } from './distribution-scope-guard';

/** Marca PAGO em todas as linhas NF_VALIDADA de um fornecedor/gestor no período (1 clique, zero N+1). */
export async function paySupplierGroup(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'distribution:manage');
  assertSupportScope(session);

  const parsed = paySupplierGroupSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para pagamento do grupo.', parsed.error.flatten().fieldErrors);
  }

  return executeTenantTransaction(session, 'distribution:manage', async (tx) => {
    if (typeof tx.$executeRaw === 'function') {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`dist-pay:${parsed.data.period}`}))`;
    }
    const lines = await tx.distributionLine.findMany({
      where: { id: { in: parsed.data.lineIds }, run: { period: parsed.data.period } },
      select: { id: true, runId: true, actor: true, status: true, invoiceStatus: true },
    });
    if (lines.length === 0) throw new NotFoundError('Nenhuma linha encontrada para pagamento.');

    for (const line of lines) {
      if (line.status !== 'PREVISTO') continue;
      const reason = getLinePaymentBlockReason({
        actor: line.actor as DistributionActor,
        status: line.status as LineStatus,
        invoiceStatus: line.invoiceStatus,
      });
      if (reason !== null) throw new ConflictError(reason);
    }

    const payableIds = lines.filter((line) => line.status === 'PREVISTO').map((line) => line.id);
    if (payableIds.length === 0) throw new ConflictError('Todas as linhas deste grupo já estão pagas ou conciliadas.');

    const now = new Date();
    const updated = await tx.distributionLine.updateMany({
      where: { id: { in: payableIds }, status: 'PREVISTO' },
      data: { status: 'PAGO', paidAt: now, updatedBy: session.userId },
    });
    if (typeof updated?.count === 'number' && updated.count !== payableIds.length) {
      throw new ConflictError('Parte das linhas já foi alterada por outro operador.');
    }

    const runIds = Array.from(new Set(lines.map((line) => line.runId)));
    const allSiblingLines = await tx.distributionLine.findMany({
      where: { runId: { in: runIds } },
      select: { runId: true, status: true },
    });

    const statusByRun = new Map<string, LineStatus[]>();
    for (const sibling of allSiblingLines) {
      const list = statusByRun.get(sibling.runId) ?? [];
      list.push(sibling.status as LineStatus);
      statusByRun.set(sibling.runId, list);
    }

    for (const [runId, statuses] of statusByRun.entries()) {
      const nextStatus = resolveAggregateRunStatus(statuses);
      await tx.distributionRun.update({
        where: { id: runId },
        data: {
          status: nextStatus,
          ...(nextStatus === 'PAGO' ? { paidAt: now } : {}),
          updatedBy: session.userId,
        },
      });
    }

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'PAY_SUPPLIER_GROUP',
      entityType: 'DistributionLine',
      entityId: payableIds[0] ?? '',
      before: { status: 'PREVISTO', count: payableIds.length },
      after: { status: 'PAGO', period: parsed.data.period, paidIds: payableIds, runIds },
    });

    return { paidCount: payableIds.length, runCount: runIds.length };
  });
}
