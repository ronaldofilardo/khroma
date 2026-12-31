import type { TenantTransaction } from '@/server/tenant-transaction';
import { emitNotificationInTx, resolveNotificationsInTx } from '@/modules/notifications/server/notification-emitter';

export async function notifyFirstLicenseBoletoRequested(
  tx: TenantTransaction,
  params: { readonly chargeId: string; readonly consumerAccountId: string; readonly actorId: string },
): Promise<void> {
  await emitNotificationInTx(tx, {
    targetOrganizationId: null, type: 'FIRST_LICENSE_BOLETO_REQUESTED',
    title: 'Solicitação de boleto da 1ª licença',
    body: 'Um integrador solicitou emissão de boleto para ativar serviços.',
    href: '/painel/faturamento', entityType: 'Charge', entityId: params.chargeId,
    dedupeKey: `billing:first-license-request:${params.chargeId}`, actorId: params.actorId,
  });
}

export async function notifyFirstLicenseBoletoSent(
  tx: TenantTransaction,
  params: { readonly chargeId: string; readonly organizationId: string; readonly actorId: string },
): Promise<void> {
  await resolveNotificationsInTx(tx, { targetOrganizationId: null, dedupeKey: `billing:first-license-request:${params.chargeId}`, resolvedBy: params.actorId });
  await emitNotificationInTx(tx, {
    targetOrganizationId: params.organizationId, type: 'FIRST_LICENSE_BOLETO_SENT',
    title: 'Boleto da 1ª licença disponível',
    body: 'O SUPORTE enviou o boleto da 1ª licença. Realize o pagamento e informe no painel.',
    href: '/painel/financeiro', entityType: 'Charge', entityId: params.chargeId,
    dedupeKey: `billing:first-license-sent:${params.chargeId}`, actorId: params.actorId,
  });
}

export async function notifyFirstLicensePaymentReported(
  tx: TenantTransaction,
  params: { readonly chargeId: string; readonly organizationId: string; readonly actorId: string },
): Promise<void> {
  await resolveNotificationsInTx(tx, { targetOrganizationId: params.organizationId, dedupeKey: `billing:first-license-sent:${params.chargeId}`, resolvedBy: params.actorId });
  await emitNotificationInTx(tx, {
    targetOrganizationId: null, type: 'FIRST_LICENSE_PAYMENT_REPORTED',
    title: 'Pagamento da 1ª licença informado',
    body: 'O integrador informou o pagamento. Confira e confirme a ativação.',
    href: '/painel/faturamento', entityType: 'Charge', entityId: params.chargeId,
    dedupeKey: `billing:first-license-paid:${params.chargeId}`, actorId: params.actorId,
  });
}

export async function notifyActivationConfirmed(
  tx: TenantTransaction,
  params: { readonly chargeId: string; readonly organizationId: string; readonly consumerAccountId: string; readonly activatedCount: number; readonly pendingLocationCount: number; readonly actorId: string },
): Promise<void> {
  await resolveNotificationsInTx(tx, { targetOrganizationId: null, dedupeKey: `billing:first-license-paid:${params.chargeId}`, resolvedBy: params.actorId });
  await resolveNotificationsInTx(tx, { targetOrganizationId: params.organizationId, dedupeKey: `billing:first-license-sent:${params.chargeId}`, resolvedBy: params.actorId });
  await emitNotificationInTx(tx, {
    targetOrganizationId: params.organizationId, type: 'PAYMENT_CONFIRMED',
    title: 'Pagamento da 1ª licença confirmado',
    body: 'O SUPORTE confirmou o pagamento da 1ª licença.',
    href: '/painel/financeiro', entityType: 'Charge', entityId: params.chargeId,
    dedupeKey: `billing:payment-confirmed:${params.chargeId}`, actorId: params.actorId,
  });
  if (params.activatedCount > 0) {
    await emitNotificationInTx(tx, {
      targetOrganizationId: params.organizationId, type: 'LICENSE_STATUS_CHANGED',
      title: `${params.activatedCount} licença(s) ativada(s)`,
      body: 'Pagamento confirmado. OK financeiro enviado ao Processador para liberação do sinal.',
      href: `/painel/consumidores/${params.consumerAccountId}`, entityType: 'ConsumerAccount', entityId: params.consumerAccountId,
      dedupeKey: `billing:license-activated:${params.chargeId}`, groupCount: params.activatedCount, actorId: params.actorId,
    });
  }
  if (params.pendingLocationCount > 0) {
    await emitNotificationInTx(tx, {
      targetOrganizationId: params.organizationId, type: 'EQUIPMENT_PENDING_LOCATION',
      title: `${params.pendingLocationCount} equipamento(s) aguardando localização`,
      body: 'Registre a posição GPS ou ponto interno para concluir a ativação.',
      href: `/painel/consumidores/${params.consumerAccountId}`, entityType: 'ConsumerAccount', entityId: params.consumerAccountId,
      dedupeKey: `location:pending:${params.consumerAccountId}`, groupCount: params.pendingLocationCount, actorId: params.actorId,
    });
  }
}

export async function notifyLicenseRevoked(
  tx: TenantTransaction,
  params: { readonly chargeId: string; readonly organizationId: string; readonly revokedCount: number },
): Promise<void> {
  await emitNotificationInTx(tx, {
    targetOrganizationId: params.organizationId, type: 'LICENSE_STATUS_CHANGED',
    title: `${params.revokedCount} licença(s) bloqueada(s) por estorno`,
    body: 'A cobrança foi estornada e os serviços associados foram bloqueados.',
    href: '/painel/financeiro', entityType: 'Charge', entityId: params.chargeId,
    dedupeKey: `billing:license-revoked:${params.chargeId}`, groupCount: params.revokedCount, actorId: null,
  });
}
