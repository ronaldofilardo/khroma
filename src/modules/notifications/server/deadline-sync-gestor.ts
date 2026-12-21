import type { TenantTransaction } from '@/server/tenant-transaction';
import { classifyClosingOverdueBracket, type ClosingOverdueBracket } from '../domain/notification-deadline-rules';
import { emitNotificationInTx } from './notification-emitter';

const BRACKET_LABELS: Record<ClosingOverdueBracket, string> = {
  ATRASO_1_30: '1 a 30 dias',
  ATRASO_31_60: '31 a 60 dias',
  ATRASO_60_MAIS: 'mais de 60 dias',
};

/** Emite aviso ao gestor quando um fechamento da carteira muda de faixa de atraso (sem valores — F39). */
export async function syncGestorDeadlinesInTx(
  tx: TenantTransaction,
  gestorOrgId: string,
  now: Date,
): Promise<number> {
  const reports = await tx.closingReport.findMany({
    where: {
      managerId: gestorOrgId,
      status: { in: ['AGUARDANDO_PAGAMENTO', 'VENCIDO'] },
      dueDate: { lt: now },
    },
    select: { id: true, period: true, dueDate: true },
    take: 200,
  });

  let syncedCount = 0;
  for (const report of reports) {
    if (!report.dueDate) continue;
    const bracket = classifyClosingOverdueBracket(report.dueDate, now);
    if (!bracket) continue;

    await emitNotificationInTx(tx, {
      targetOrganizationId: gestorOrgId,
      type: 'INTEGRATOR_OVERDUE_BRACKET',
      title: `Fechamento ${report.period} em atraso (${BRACKET_LABELS[bracket]})`,
      body: 'Um integrador da sua carteira mudou de faixa de atraso no fechamento mensal.',
      href: '/painel/saude-financeira',
      entityType: 'ClosingReport',
      entityId: report.id,
      dedupeKey: `gestor:overdue:${report.id}:${bracket}`,
      actorId: null,
    });
    syncedCount += 1;
  }
  return syncedCount;
}
