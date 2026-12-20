import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import { assertSupportScope } from '@/modules/billing/server/integrator-scope';
import { reportIdInputSchema } from '@/modules/billing/types';
import { getEmissionError } from '@/modules/billing/domain/closing-cycle-rules';
import { commitClosingReportCore } from './closing-report-emission-core';
import { issueClosingReportBoleto, prepareClosingReportEmission } from './closing-report-boleto-emitter';

/** Cobrança principal do fechamento em 3 fases (R-40): lê -> Asaas fora da tx -> grava. */
export async function emitClosingReport(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'closing:emit');
  assertSupportScope(session);

  const parsed = reportIdInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para emissão.', parsed.error.flatten().fieldErrors);
  }

  const now = new Date();
  const phaseA = await executeTenantTransaction(session, 'closing:emit', async (tx) => {
    const report = await tx.closingReport.findFirst({
      where: { id: parsed.data.reportId },
      select: { id: true, organizationId: true, status: true, period: true, totalAmount: true, cutoffDate: true },
    });
    if (report === null) throw new NotFoundError('Fechamento não encontrado.');

    const emissionError = getEmissionError({ status: report.status, cutoffDate: report.cutoffDate, now });
    if (emissionError !== null) throw new ConflictError(emissionError);

    const prepared = await prepareClosingReportEmission(tx, {
      reportId: report.id,
      organizationId: report.organizationId,
      period: report.period,
      totalAmount: report.totalAmount,
      now,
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

  return executeTenantTransaction(session, 'closing:emit', (tx) =>
    commitClosingReportCore(tx, {
      report: phaseA.report,
      prepared: phaseA.prepared,
      asaasChargeId,
      actorUserId: session.userId,
      now,
    }),
  );
}
