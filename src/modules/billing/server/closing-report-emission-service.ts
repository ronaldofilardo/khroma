import { randomUUID } from 'node:crypto';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { assertIntegratorScope } from '@/modules/billing/server/integrator-scope';
import { toNumber } from '@/modules/billing/server/amount';
import { addDays } from '@/modules/billing/domain/billing-rules';
import { reportIdInputSchema } from '@/modules/billing/types';

const REPORT_DUE_DAYS = 10; // Q-06 em aberto: provisório, parâmetro futuro do SUPORTE

/** Emite a cobrança do relatório na conta Asaas do SUPORTE (simulada). */
export async function emitClosingReport(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'billing:manage');
  assertIntegratorScope(session);

  const parsed = reportIdInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para emissão.', parsed.error.flatten().fieldErrors);
  }

  return executeTenantTransaction(session, 'billing:manage', async (tx) => {
    const report = await tx.closingReport.findFirst({
      where: { id: parsed.data.reportId, organizationId: session.organizationId },
      select: { id: true, status: true, period: true, totalAmount: true },
    });
    if (report === null) throw new NotFoundError('Fechamento não encontrado.');
    if (report.status !== 'GERADO') {
      throw new ConflictError('Fechamento já emitido ou encerrado.');
    }

    const now = new Date();
    const updated = await tx.closingReport.update({
      where: { id: report.id, organizationId: session.organizationId },
      data: {
        status: 'AGUARDANDO_PAGAMENTO',
        dueDate: addDays(now, REPORT_DUE_DAYS),
        asaasChargeId: `asaas_sim_${randomUUID()}`,
      },
    });

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'EMIT_CLOSING_REPORT',
      entityType: 'ClosingReport',
      entityId: report.id,
      before: { status: report.status },
      after: {
        status: updated.status,
        dueDate: updated.dueDate,
        total: toNumber(report.totalAmount),
      },
    });

    return updated;
  });
}
