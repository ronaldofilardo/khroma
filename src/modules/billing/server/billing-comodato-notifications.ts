import type { TenantTransaction } from '@/server/tenant-transaction';
import { emitNotificationInTx, resolveNotificationsInTx } from '@/modules/notifications/server/notification-emitter';
import { resolveOrgManagerIdInTx } from '@/modules/notifications/server/notification-manager-lookup';

export async function notifyComodatoBoletoSent(
  tx: TenantTransaction,
  params: { readonly installmentId: string; readonly organizationId: string; readonly actorId: string; readonly groupCount?: number; readonly summaryLabel?: string },
): Promise<void> {
  const count = params.groupCount && params.groupCount > 1 ? params.groupCount : 1;
  const title = count > 1 ? `Boletos de comodato disponíveis (${count})` : 'Boleto de comodato disponível';
  const body = params.summaryLabel ?? (count > 1 ? `O SUPORTE enviou ${count} parcelas de comodato agrupadas.` : 'O SUPORTE enviou o boleto da parcela de comodato.');
  await emitNotificationInTx(tx, {
    targetOrganizationId: params.organizationId, type: 'FIRST_LICENSE_BOLETO_SENT', title, body,
    href: '/painel/financeiro', entityType: 'ComodatoInstallment', entityId: params.installmentId,
    dedupeKey: `billing:comodato-boleto:${params.installmentId}`, groupCount: count, actorId: params.actorId,
  });
}

export async function notifyComodatoPaymentReported(
  tx: TenantTransaction,
  params: {
    readonly installmentId: string; readonly organizationId: string; readonly actorId: string;
    readonly managerId?: string | null; readonly integratorName?: string; readonly productLabel?: string; readonly installmentLabel?: string;
  },
): Promise<void> {
  await resolveNotificationsInTx(tx, { targetOrganizationId: params.organizationId, dedupeKey: `billing:comodato-boleto:${params.installmentId}`, resolvedBy: params.actorId });
  const title = params.integratorName ? `Pagamento de comodato — ${params.integratorName}` : 'Pagamento de comodato informado';
  const details = [params.installmentLabel ? `Parcela ${params.installmentLabel}` : '', params.productLabel ?? ''].filter(Boolean).join(' · ');
  const body = details ? `${details}. Confirme no faturamento.` : 'O integrador informou pagamento de parcela de comodato. Confirme no faturamento.';
  await emitNotificationInTx(tx, {
    targetOrganizationId: null, type: 'COMODATO_PAYMENT_REPORTED', title, body,
    href: '/painel/faturamento', entityType: 'ComodatoInstallment', entityId: params.installmentId,
    dedupeKey: `billing:comodato-paid:${params.installmentId}`, actorId: params.actorId,
  });
  const managerId = await resolveOrgManagerIdInTx(tx, params.organizationId, params.managerId);
  if (managerId) {
    await emitNotificationInTx(tx, {
      targetOrganizationId: managerId, type: 'GESTOR_COMODATO_PAYMENT_REPORTED',
      title: params.integratorName ? `Comodato informado — ${params.integratorName}` : 'Pagamento de comodato informado na carteira',
      body: 'Um integrador da sua carteira informou pagamento de parcela de comodato.',
      href: `/painel/gestores/integrador/${params.organizationId}?aba=financeiro-b2b`,
      entityType: 'ComodatoInstallment', entityId: params.installmentId,
      dedupeKey: `gestor:comodato-paid:${params.installmentId}`, actorId: params.actorId,
    });
  }
}

export async function notifyComodatoPaymentConfirmed(
  tx: TenantTransaction,
  params: { readonly installmentId: string; readonly organizationId: string; readonly actorId: string },
): Promise<void> {
  await resolveNotificationsInTx(tx, { targetOrganizationId: null, dedupeKey: `billing:comodato-paid:${params.installmentId}`, resolvedBy: params.actorId });
  await resolveNotificationsInTx(tx, { targetOrganizationId: params.organizationId, dedupeKey: `billing:comodato-boleto:${params.installmentId}`, resolvedBy: params.actorId });
  await emitNotificationInTx(tx, {
    targetOrganizationId: params.organizationId, type: 'PAYMENT_CONFIRMED', title: 'Pagamento de comodato confirmado',
    body: 'O SUPORTE confirmou o pagamento da parcela de comodato.', href: '/painel/financeiro',
    entityType: 'ComodatoInstallment', entityId: params.installmentId,
    dedupeKey: `billing:comodato-confirmed:${params.installmentId}`, actorId: params.actorId,
  });
}

export async function notifyComodatoWithdrawalStarted(
  tx: TenantTransaction,
  params: { readonly withdrawalId: string; readonly organizationId: string; readonly managerId: string | null; readonly serialNumber: string; readonly actorId: string },
): Promise<void> {
  await emitNotificationInTx(tx, {
    targetOrganizationId: params.organizationId, type: 'COMODATO_WITHDRAWAL_PENDING',
    title: `Retirada de comodato — ${params.serialNumber}`, body: 'Defina reinstalação ou devolução dentro da janela de 30 dias.',
    href: '/painel/equipamentos', entityType: 'ComodatoWithdrawal', entityId: params.withdrawalId,
    dedupeKey: `billing:comodato-withdrawal:${params.withdrawalId}`, actorId: params.actorId,
  });
  if (params.managerId) {
    await emitNotificationInTx(tx, {
      targetOrganizationId: params.managerId, type: 'COMODATO_WITHDRAWAL_STARTED',
      title: `Retirada de comodato — ${params.serialNumber}`, body: 'Um integrador retirou equipamento em comodato aguardando destino.',
      href: `/painel/gestores/integrador/${params.organizationId}?aba=financeiro-b2b`,
      entityType: 'ComodatoWithdrawal', entityId: params.withdrawalId,
      dedupeKey: `billing:comodato-withdrawal-gestor:${params.withdrawalId}`, actorId: params.actorId,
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
