import { z } from 'zod';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { assertSupportScope } from '@/modules/billing/server/integrator-scope';
import { toNumber } from '@/modules/billing/server/amount';
import { addDays, sumAmounts } from '@/modules/billing/domain/billing-rules';
import { findCurrentDeadlineConfig } from '@/modules/billing/domain/closing-deadline-rules';
import { createAsaasBoleto } from './asaas-charge-creator';
import { ensureGlobalAsaasCustomerForOrg } from './asaas-global-customer-resolver';
import { syncPostEmissionHeldAmount } from './closing-dispute-held-sync';

const complementInputSchema = z.object({
  reportId: z.string().uuid('ID do relatório inválido.'),
});

const CHARGED_STATUSES = ['AGUARDANDO_PAGAMENTO', 'AGUARDANDO_RESOLUCAO', 'VENCIDO', 'QUITADO'];

/** Cobra contestações confirmadas em 3 fases (R-40): lê -> Asaas fora da tx -> grava. */
export async function emitComplementCharge(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'closing:emit');
  assertSupportScope(session);

  const parsed = complementInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para cobrança complementar.', parsed.error.flatten().fieldErrors);
  }

  const now = new Date();
  const phaseA = await executeTenantTransaction(session, 'closing:emit', async (tx) => {
    const report = await tx.closingReport.findFirst({
      where: { id: parsed.data.reportId },
      select: { id: true, organizationId: true, status: true },
    });
    if (report === null) throw new NotFoundError('Fechamento não encontrado.');
    if (!CHARGED_STATUSES.includes(report.status)) {
      throw new ConflictError('A cobrança complementar só existe depois da cobrança principal.');
    }

    const pending = await tx.closingReportDispute.findMany({
      where: { reportId: report.id, status: 'CONFIRMADA', chargedAt: null, complementChargeId: null },
      select: { id: true, line: { select: { amount: true } } },
    });
    if (pending.length === 0) {
      throw new ConflictError('Nenhuma contestação confirmada aguardando cobrança.');
    }
    const amount = sumAmounts(pending.map((dispute) => toNumber(dispute.line.amount)));

    const deadlines = await tx.supportDeadlineConfig.findMany({
      select: { id: true, version: true, contestationDays: true, minDaysBeforeDue: true, validFrom: true, validTo: true },
    });
    const deadline = findCurrentDeadlineConfig(deadlines, now);
    if (deadline === null) {
      throw new ValidationError('Prazos de fechamento ainda não configurados pelo SUPORTE.');
    }
    return { report, pending, amount, dueDate: addDays(now, deadline.minDaysBeforeDue) };
  });

  const asaasCustomerId = await ensureGlobalAsaasCustomerForOrg(phaseA.report.organizationId);
  const asaasChargeId = await createAsaasBoleto({
    amount: phaseA.amount,
    dueDate: phaseA.dueDate,
    description: `Complemento de fechamento ${phaseA.report.id}`,
    externalReference: phaseA.report.id,
    asaasCustomerId,
  });

  return executeTenantTransaction(session, 'closing:emit', async (tx) => {
    const charge = await tx.closingComplementCharge.create({
      data: {
        reportId: phaseA.report.id,
        organizationId: phaseA.report.organizationId,
        amount: phaseA.amount,
        dueDate: phaseA.dueDate,
        asaasChargeId,
        createdBy: session.userId,
      },
    });
    const pendingIds = phaseA.pending.map((dispute) => dispute.id);
    const updatedDisputes = await tx.closingReportDispute.updateMany({
      where: {
        id: { in: pendingIds },
        status: 'CONFIRMADA',
        chargedAt: null,
        complementChargeId: null,
      },
      data: { complementChargeId: charge.id, chargedAt: now },
    });
    if (
      updatedDisputes &&
      typeof updatedDisputes.count === 'number' &&
      updatedDisputes.count !== pendingIds.length
    ) {
      throw new ConflictError('Contestações já foram cobradas concorrentemente.');
    }
    await syncPostEmissionHeldAmount(tx, phaseA.report.id, phaseA.report.status);
    await recordAudit(tx, session.userId, phaseA.report.organizationId, {
      action: 'EMIT_CLOSING_COMPLEMENT',
      entityType: 'ClosingComplementCharge',
      entityId: charge.id,
      after: { reportId: phaseA.report.id, amount: phaseA.amount, disputes: phaseA.pending.length },
    });
    return charge;
  });
}
