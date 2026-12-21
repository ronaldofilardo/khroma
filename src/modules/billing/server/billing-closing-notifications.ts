import type { TenantTransaction } from '@/server/tenant-transaction';
import { emitNotificationInTx, resolveNotificationsInTx } from '@/modules/notifications/server/notification-emitter';

export async function notifyClosingReportCommitted(
  tx: TenantTransaction,
  params: { readonly reportId: string; readonly organizationId: string; readonly period: string; readonly acceptedByIntegrator: boolean; readonly actorId: string },
): Promise<void> {
  if (params.acceptedByIntegrator) {
    await resolveNotificationsInTx(tx, { targetOrganizationId: params.organizationId, dedupeKey: `closing:emitted:${params.reportId}`, resolvedBy: params.actorId });
    return;
  }
  await emitNotificationInTx(tx, {
    targetOrganizationId: params.organizationId, type: 'CLOSING_REPORT_EMITTED',
    title: `Fechamento ${params.period} emitido`,
    body: 'Confira o relatório, conteste linhas divergentes ou finalize o aceite.',
    href: '/painel/financeiro', entityType: 'ClosingReport', entityId: params.reportId,
    dedupeKey: `closing:emitted:${params.reportId}`, actorId: params.actorId,
  });
}

export async function notifyClosingDisputeOpened(
  tx: TenantTransaction,
  params: { readonly disputeId: string; readonly reportId: string; readonly organizationId: string; readonly managerId: string | null; readonly actorId: string },
): Promise<void> {
  await resolveNotificationsInTx(tx, { targetOrganizationId: params.organizationId, dedupeKey: `closing:emitted:${params.reportId}`, resolvedBy: params.actorId });
  await emitNotificationInTx(tx, {
    targetOrganizationId: params.managerId, type: 'CLOSING_DISPUTE_OPENED',
    title: 'Nova contestação de fechamento',
    body: 'Uma linha do relatório de fechamento foi contestada e aguarda análise.',
    href: params.managerId ? '/painel/contestacoes' : '/painel/faturamento',
    entityType: 'ClosingReportDispute', entityId: params.disputeId,
    dedupeKey: `closing:dispute:${params.disputeId}`, actorId: params.actorId,
  });
}

export async function notifyClosingDisputeResolved(
  tx: TenantTransaction,
  params: { readonly disputeId: string; readonly organizationId: string; readonly managerId: string | null; readonly decision: 'CONFIRMADA' | 'CANCELADA'; readonly actorId: string },
): Promise<void> {
  await resolveNotificationsInTx(tx, { targetOrganizationId: null, dedupeKey: `closing:dispute:${params.disputeId}`, resolvedBy: params.actorId });
  if (params.managerId) {
    await resolveNotificationsInTx(tx, { targetOrganizationId: params.managerId, dedupeKey: `closing:dispute:${params.disputeId}`, resolvedBy: params.actorId });
  }
  const label = params.decision === 'CONFIRMADA' ? 'confirmada' : 'cancelada';
  await emitNotificationInTx(tx, {
    targetOrganizationId: params.organizationId, type: 'CLOSING_DISPUTE_RESOLVED',
    title: `Contestação ${label}`,
    body: `Sua contestação de fechamento foi ${label}.`,
    href: '/painel/financeiro', entityType: 'ClosingReportDispute', entityId: params.disputeId,
    dedupeKey: `closing:dispute-resolved:${params.disputeId}`, actorId: params.actorId,
  });
}

export async function resolveClosingDisputeWithdrawn(
  tx: TenantTransaction,
  params: { readonly disputeId: string; readonly managerId: string | null; readonly actorId: string },
): Promise<void> {
  await resolveNotificationsInTx(tx, { targetOrganizationId: null, dedupeKey: `closing:dispute:${params.disputeId}`, resolvedBy: params.actorId });
  if (params.managerId) {
    await resolveNotificationsInTx(tx, { targetOrganizationId: params.managerId, dedupeKey: `closing:dispute:${params.disputeId}`, resolvedBy: params.actorId });
  }
}

export async function notifyClosingSettled(
  tx: TenantTransaction,
  params: { readonly entityId: string; readonly organizationId: string; readonly isComplement: boolean; readonly actorId: string },
): Promise<void> {
  await resolveNotificationsInTx(tx, { targetOrganizationId: params.organizationId, dedupeKey: `closing:emitted:${params.entityId}`, resolvedBy: params.actorId });
  await resolveNotificationsInTx(tx, { targetOrganizationId: params.organizationId, dedupeKey: `closing:deadline:${params.entityId}`, resolvedBy: params.actorId });
  await resolveNotificationsInTx(tx, { targetOrganizationId: params.organizationId, dedupeKey: `closing:overdue:${params.entityId}`, resolvedBy: params.actorId });
  await emitNotificationInTx(tx, {
    targetOrganizationId: params.organizationId, type: 'PAYMENT_CONFIRMED',
    title: params.isComplement ? 'Cobrança complementar quitada' : 'Fechamento mensal quitado',
    body: 'Pagamento confirmado pelo SUPORTE.',
    href: '/painel/financeiro',
    entityType: params.isComplement ? 'ClosingComplementCharge' : 'ClosingReport',
    entityId: params.entityId, dedupeKey: `closing:settled:${params.entityId}`, actorId: params.actorId,
  });
}
