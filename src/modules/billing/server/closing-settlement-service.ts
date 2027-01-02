import { z } from 'zod';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { assertSupportScope } from '@/modules/billing/server/integrator-scope';
import { releaseIntegratorBlocksIfCurrent } from '@/modules/billing/server/integrator-block-release';
import { emitClosingSettlementXeqmateSignals, emitComplementSettlementXeqmateSignals } from '@/modules/billing/server/closing-xeqmate-sync';
import { notifyClosingSettled } from './billing-closing-notifications';
import { trySettleResolvedClosingReport } from './closing-resolution-settle';

const settleInputSchema = z.object({
  id: z.string().uuid('Identificador inválido.'),
});

const SETTLABLE_STATUSES = new Set(['AGUARDANDO_PAGAMENTO', 'VENCIDO']);

/** Quitação manual auditada de fechamento mensal pelo SUPORTE (libera bloqueio do integrador). */
export async function settleClosingReport(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'closing:emit');
  assertSupportScope(session);

  const parsed = settleInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para quitação.', parsed.error.flatten().fieldErrors);
  }

  return executeTenantTransaction(session, 'closing:emit', async (tx) => {
    const report = await tx.closingReport.findFirst({
      where: { id: parsed.data.id },
      select: { id: true, organizationId: true, status: true },
    });
    if (report === null) throw new NotFoundError('Fechamento não encontrado.');
    if (!SETTLABLE_STATUSES.has(report.status)) {
      throw new ConflictError('Apenas fechamentos em aberto ou vencidos podem ser quitados.');
    }

    const now = new Date();
    const res = await tx.closingReport.updateMany({
      where: { id: report.id, organizationId: report.organizationId, status: { in: ['AGUARDANDO_PAGAMENTO', 'VENCIDO'] } },
      data: { status: 'QUITADO', paidAt: now },
    });
    if (res.count !== 1) throw new ConflictError('Fechamento já quitado ou alterado.');
    const released = await releaseIntegratorBlocksIfCurrent(
      tx, report.organizationId, 'Quitação manual do fechamento pelo SUPORTE.',
    );
    await emitClosingSettlementXeqmateSignals(tx, { reportId: report.id, organizationId: report.organizationId });

    await recordAudit(tx, session.userId, report.organizationId, {
      action: 'QUIT_CLOSING_REPORT_MANUAL', entityType: 'ClosingReport', entityId: report.id,
      before: { status: report.status }, after: { status: 'QUITADO', paidAt: now, releasedBlocks: released },
    });
    await notifyClosingSettled(tx, { entityId: report.id, organizationId: report.organizationId, isComplement: false, actorId: session.userId });
    return { ...report, status: 'QUITADO' as const, paidAt: now };
  });
}

/** Quitação manual auditada de cobrança complementar pelo SUPORTE. */
export async function settleComplementCharge(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'closing:emit');
  assertSupportScope(session);

  const parsed = settleInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para quitação.', parsed.error.flatten().fieldErrors);
  }

  return executeTenantTransaction(session, 'closing:emit', async (tx) => {
    const charge = await tx.closingComplementCharge.findFirst({
      where: { id: parsed.data.id },
      select: { id: true, reportId: true, organizationId: true, status: true },
    });
    if (charge === null) throw new NotFoundError('Cobrança complementar não encontrada.');
    if (!SETTLABLE_STATUSES.has(charge.status)) {
      throw new ConflictError('Cobrança complementar já quitada ou encerrada.');
    }

    const now = new Date();
    const res = await tx.closingComplementCharge.updateMany({
      where: { id: charge.id, status: { in: ['AGUARDANDO_PAGAMENTO', 'VENCIDO'] } },
      data: { status: 'QUITADO', paidAt: now },
    });
    if (res.count !== 1) throw new ConflictError('Cobrança complementar já quitada ou alterada.');
    await trySettleResolvedClosingReport(tx, { reportId: charge.reportId, now, actorId: session.userId });
    const released = await releaseIntegratorBlocksIfCurrent(
      tx, charge.organizationId, 'Quitação manual da cobrança complementar pelo SUPORTE.',
    );
    await emitComplementSettlementXeqmateSignals(tx, charge.organizationId);

    await recordAudit(tx, session.userId, charge.organizationId, {
      action: 'QUIT_CLOSING_COMPLEMENT_MANUAL', entityType: 'ClosingComplementCharge', entityId: charge.id,
      before: { status: charge.status }, after: { status: 'QUITADO', paidAt: now, releasedBlocks: released },
    });
    await notifyClosingSettled(tx, { entityId: charge.id, organizationId: charge.organizationId, isComplement: true, actorId: session.userId });
    return { ...charge, status: 'QUITADO' as const, paidAt: now };
  });
}
