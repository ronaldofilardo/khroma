import type { TenantTransaction } from '@/server/tenant-transaction';
import { emitNotificationInTx, resolveNotificationsInTx } from '@/modules/notifications/server/notification-emitter';

export async function notifyComodatoBoletoSent(
  tx: TenantTransaction,
  params: { readonly installmentId: string; readonly organizationId: string; readonly actorId: string },
): Promise<void> {
  await emitNotificationInTx(tx, {
    targetOrganizationId: params.organizationId,
    type: 'FIRST_LICENSE_BOLETO_SENT',
    title: 'Boleto de comodato disponível',
    body: 'O SUPORTE enviou o boleto da parcela de comodato.',
    href: '/painel/financeiro',
    entityType: 'ComodatoInstallment',
    entityId: params.installmentId,
    dedupeKey: `billing:comodato-boleto:${params.installmentId}`,
    actorId: params.actorId,
  });
}

export async function notifyComodatoPaymentReported(
  tx: TenantTransaction,
  params: { readonly installmentId: string; readonly organizationId: string; readonly actorId: string },
): Promise<void> {
  await resolveNotificationsInTx(tx, { targetOrganizationId: params.organizationId, dedupeKey: `billing:comodato-boleto:${params.installmentId}`, resolvedBy: params.actorId });
  await emitNotificationInTx(tx, {
    targetOrganizationId: null,
    type: 'COMODATO_PAYMENT_REPORTED',
    title: 'Pagamento de comodato informado',
    body: 'O integrador informou pagamento de parcela de comodato. Confirme no faturamento.',
    href: '/painel/faturamento',
    entityType: 'ComodatoInstallment',
    entityId: params.installmentId,
    dedupeKey: `billing:comodato-paid:${params.installmentId}`,
    actorId: params.actorId,
  });
}

export async function notifyComodatoPaymentConfirmed(
  tx: TenantTransaction,
  params: { readonly installmentId: string; readonly organizationId: string; readonly actorId: string },
): Promise<void> {
  await resolveNotificationsInTx(tx, { targetOrganizationId: null, dedupeKey: `billing:comodato-paid:${params.installmentId}`, resolvedBy: params.actorId });
  await resolveNotificationsInTx(tx, { targetOrganizationId: params.organizationId, dedupeKey: `billing:comodato-boleto:${params.installmentId}`, resolvedBy: params.actorId });
  await emitNotificationInTx(tx, {
    targetOrganizationId: params.organizationId,
    type: 'PAYMENT_CONFIRMED',
    title: 'Pagamento de comodato confirmado',
    body: 'O SUPORTE confirmou o pagamento da parcela de comodato.',
    href: '/painel/financeiro',
    entityType: 'ComodatoInstallment',
    entityId: params.installmentId,
    dedupeKey: `billing:comodato-confirmed:${params.installmentId}`,
    actorId: params.actorId,
  });
}

export async function notifyComodatoWithdrawalStarted(
  tx: TenantTransaction,
  params: { readonly withdrawalId: string; readonly organizationId: string; readonly managerId: string | null; readonly serialNumber: string; readonly actorId: string },
): Promise<void> {
  await emitNotificationInTx(tx, {
    targetOrganizationId: params.organizationId,
    type: 'COMODATO_WITHDRAWAL_PENDING',
    title: `Retirada de comodato — ${params.serialNumber}`,
    body: 'Defina reinstalação ou devolução dentro da janela de 30 dias.',
    href: '/painel/equipamentos',
    entityType: 'ComodatoWithdrawal',
    entityId: params.withdrawalId,
    dedupeKey: `billing:comodato-withdrawal:${params.withdrawalId}`,
    actorId: params.actorId,
  });
  if (params.managerId) {
    await emitNotificationInTx(tx, {
      targetOrganizationId: params.managerId,
      type: 'COMODATO_WITHDRAWAL_STARTED',
      title: `Retirada de comodato — ${params.serialNumber}`,
      body: 'Um integrador retirou equipamento em comodato aguardando destino.',
      href: '/painel/distribuicao',
      entityType: 'ComodatoWithdrawal',
      entityId: params.withdrawalId,
      dedupeKey: `billing:comodato-withdrawal-gestor:${params.withdrawalId}`,
      actorId: params.actorId,
    });
  }
}

export async function notifyComodatoWithdrawalResolved(
  tx: TenantTransaction,
  params: { readonly withdrawalId: string; readonly organizationId: string; readonly managerId: string | null; readonly actorId: string },
): Promise<void> {
  await resolveNotificationsInTx(tx, { targetOrganizationId: params.organizationId, dedupeKey: `billing:comodato-withdrawal:${params.withdrawalId}`, resolvedBy: params.actorId });
  if (params.managerId) {
    await resolveNotificationsInTx(tx, { targetOrganizationId: params.managerId, dedupeKey: `billing:comodato-withdrawal-gestor:${params.withdrawalId}`, resolvedBy: params.actorId });
  }
}
