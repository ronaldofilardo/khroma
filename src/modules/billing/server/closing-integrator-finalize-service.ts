import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import { assertIntegratorScope } from '@/modules/billing/server/integrator-scope';
import { reportIdInputSchema } from '@/modules/billing/types';
import { getContestationError } from '@/modules/billing/domain/closing-cycle-rules';
import { commitClosingReportCore } from './closing-report-emission-core';
import { issueClosingReportBoleto, prepareClosingReportEmission } from './closing-report-boleto-emitter';

/**
 * Integrador encerra a janela de contestação antecipadamente e emite a cobrança
 * líquida em 3 fases (R-40): lê/valida -> Asaas fora da tx -> grava.
 */
export async function finalizeIntegratorClosing(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'closing:dispute');
  assertIntegratorScope(session);

  const parsed = reportIdInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para finalizar fechamento.', parsed.error.flatten().fieldErrors);
  }

  const now = new Date();
  const phaseA = await executeTenantTransaction(session, 'closing:dispute', async (tx) => {
    const report = await tx.closingReport.findFirst({
      where: { id: parsed.data.reportId, organizationId: session.organizationId },
      select: { id: true, organizationId: true, status: true, period: true, totalAmount: true, cutoffDate: true },
    });
    if (report === null) throw new NotFoundError('Fechamento não encontrado.');

    const windowError = getContestationError({ status: report.status, cutoffDate: report.cutoffDate, now });
    if (windowError !== null) throw new ConflictError(windowError);

    const prepared = await prepareClosingReportEmission(tx, {
      reportId: report.id,
      organizationId: report.organizationId,
      period: report.period,
      totalAmount: report.totalAmount,
      now,
      allowEarlyDueDateBump: true,
    });
    return { report, prepared };
  });

  const asaasChargeId =
    phaseA.prepared.mode === 'BOLETO'
      ? await issueClosingReportBoleto({
          reportId: phaseA.report.id,
          organizationId: phaseA.report.organizationId,
          period: phaseA.report.period,
          chargedAmount: phaseA.prepared.chargedAmount,
          dueDate: phaseA.prepared.dueDate,
        })
      : null;

  return executeTenantTransaction(session, 'closing:dispute', (tx) =>
    commitClosingReportCore(tx, {
      report: phaseA.report,
      prepared: phaseA.prepared,
      asaasChargeId,
      actorUserId: session.userId,
      now,
      acceptedAt: now,
      acceptedBy: session.userId,
    }),
  );
}
