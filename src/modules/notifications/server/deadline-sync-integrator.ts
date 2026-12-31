import type { TenantTransaction } from '@/server/tenant-transaction';
import {
  CLOSING_SOON_DAYS,
  COMODATO_SOON_DAYS,
  isWithinUpcomingWindow,
} from '../domain/notification-deadline-rules';
import { emitNotificationInTx, resolveNotificationsInTx } from './notification-emitter';

/** Atualiza pendências por prazo do Integrador (zero cron / zero HTTP Asaas). */
export async function syncIntegratorDeadlinesInTx(
  tx: TenantTransaction,
  organizationId: string,
  now: Date,
): Promise<number> {
  let syncedCount = 0;

  const reports = await tx.closingReport.findMany({
    where: { organizationId, status: { in: ['GERADO', 'AGUARDANDO_PAGAMENTO'] } },
    select: { id: true, period: true, cutoffDate: true, dueDate: true },
    take: 50,
  });
  for (const report of reports) {
    const cutoffSoon = report.cutoffDate ? isWithinUpcomingWindow(report.cutoffDate, now, CLOSING_SOON_DAYS) : false;
    const dueSoon = report.dueDate ? isWithinUpcomingWindow(report.dueDate, now, CLOSING_SOON_DAYS) : false;
    if (!cutoffSoon && !dueSoon) continue;
    await emitNotificationInTx(tx, {
      targetOrganizationId: organizationId, type: 'CLOSING_DEADLINE_SOON',
      title: `Prazo próximo — fechamento ${report.period}`,
      body: 'Confira o prazo de contestação ou vencimento do relatório de fechamento.',
      href: '/painel/financeiro', entityType: 'ClosingReport', entityId: report.id,
      dedupeKey: `closing:deadline:${report.id}`, actorId: null,
    });
    syncedCount += 1;
  }

  const pendingCharges = await tx.charge.findMany({
    where: {
      organizationId, channel: 'INTEGRADOR_ASAAS', deletedAt: null,
      status: { in: ['EMITIDA', 'VENCIDA'] },
      OR: [{ asaasInvoiceUrl: null }, { dueDate: { lt: now } }],
    },
    select: { id: true },
    take: 100,
  });
  if (pendingCharges.length > 0) {
    await emitNotificationInTx(tx, {
      targetOrganizationId: organizationId, type: 'INTEGRATOR_ASAAS_PENDING_LINK',
      title: `${pendingCharges.length} parcela(s) sem link ou vencida(s)`,
      body: 'Gere o link de cobrança ou cobre os clientes com parcelas em aberto.',
      href: '/painel/financeiro', entityType: 'Charge', entityId: pendingCharges[0]?.id ?? null,
      dedupeKey: `integrator-asaas:pending-links:${organizationId}`,
      groupCount: pendingCharges.length, actorId: null,
    });
    syncedCount += 1;
  } else {
    await resolveNotificationsInTx(tx, {
      targetOrganizationId: organizationId,
      dedupeKey: `integrator-asaas:pending-links:${organizationId}`,
      resolvedBy: null,
    });
  }

  const withdrawals = await tx.comodatoWithdrawal.findMany({
    where: { organizationId, status: 'AGUARDANDO_DESTINO' },
    select: { id: true, returnDeadlineAt: true },
    take: 50,
  });
  for (const withdrawal of withdrawals) {
    const isOverdue = withdrawal.returnDeadlineAt.getTime() < now.getTime();
    if (!isOverdue && !isWithinUpcomingWindow(withdrawal.returnDeadlineAt, now, COMODATO_SOON_DAYS)) continue;
    await emitNotificationInTx(tx, {
      targetOrganizationId: organizationId, type: 'COMODATO_WITHDRAWAL_PENDING',
      title: isOverdue ? 'Prazo de retirada de comodato vencido' : 'Prazo de retirada de comodato próximo do fim',
      body: isOverdue
        ? 'A janela de 30 dias foi excedida — regularize a devolução ou reinstalação para evitar multa.'
        : 'Restam poucos dias da janela de 30 dias para devolver ou reinstalar.',
      href: '/painel/equipamentos', entityType: 'ComodatoWithdrawal', entityId: withdrawal.id,
      dedupeKey: `billing:comodato-withdrawal:${withdrawal.id}`, actorId: null,
    });
    syncedCount += 1;
  }

  return syncedCount;
}
