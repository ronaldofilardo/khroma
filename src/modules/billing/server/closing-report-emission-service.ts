import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import { assertSupportScope } from '@/modules/billing/server/integrator-scope';
import { reportIdInputSchema } from '@/modules/billing/types';
import { getEmissionError } from '@/modules/billing/domain/closing-cycle-rules';
import { emitClosingReportCore } from './closing-report-emission-core';

/** Cobrança principal do fechamento, emitida pelo SUPORTE depois do corte da contestação. */
export async function emitClosingReport(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'closing:emit');
  assertSupportScope(session);

  const parsed = reportIdInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para emissão.', parsed.error.flatten().fieldErrors);
  }

  return executeTenantTransaction(session, 'closing:emit', async (tx) => {
    const now = new Date();
    const report = await tx.closingReport.findFirst({
      where: { id: parsed.data.reportId },
      select: { id: true, organizationId: true, status: true, period: true, totalAmount: true, cutoffDate: true },
    });
    if (report === null) throw new NotFoundError('Fechamento não encontrado.');

    const emissionError = getEmissionError({ status: report.status, cutoffDate: report.cutoffDate, now });
    if (emissionError !== null) throw new ConflictError(emissionError);

    return emitClosingReportCore(tx, { report, actorUserId: session.userId, now });
  });
}
