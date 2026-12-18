import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import { assertIntegratorScope } from '@/modules/billing/server/integrator-scope';
import { reportIdInputSchema } from '@/modules/billing/types';
import { getContestationError } from '@/modules/billing/domain/closing-cycle-rules';
import { emitClosingReportCore } from './closing-report-emission-core';

/**
 * Integrador encerra a janela de contestação antecipadamente e emite a cobrança
 * líquida das linhas não contestadas (ou encaminha para resolução se saldo zero).
 */
export async function finalizeIntegratorClosing(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'closing:dispute');
  assertIntegratorScope(session);

  const parsed = reportIdInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para finalizar fechamento.', parsed.error.flatten().fieldErrors);
  }

  return executeTenantTransaction(session, 'closing:dispute', async (tx) => {
    const now = new Date();
    const report = await tx.closingReport.findFirst({
      where: { id: parsed.data.reportId, organizationId: session.organizationId },
      select: { id: true, organizationId: true, status: true, period: true, totalAmount: true, cutoffDate: true },
    });
    if (report === null) throw new NotFoundError('Fechamento não encontrado.');

    const windowError = getContestationError({ status: report.status, cutoffDate: report.cutoffDate, now });
    if (windowError !== null) throw new ConflictError(windowError);

    return emitClosingReportCore(tx, {
      report,
      actorUserId: session.userId,
      now,
      allowEarlyDueDateBump: true,
      acceptedAt: now,
      acceptedBy: session.userId,
    });
  });
}
