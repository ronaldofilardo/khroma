import type { TenantTransaction } from '@/server/tenant-transaction';
import { emitNotificationInTx, resolveNotificationsInTx } from '@/modules/notifications/server/notification-emitter';

async function loadManagerId(tx: TenantTransaction, organizationId: string): Promise<string | null> {
  if (typeof tx.organization?.findUnique !== 'function') return null;
  const org = await tx.organization.findUnique({ where: { id: organizationId }, select: { managerId: true } });
  return org?.managerId ?? null;
}

export async function notifyAccessBlockChanged(
  tx: TenantTransaction,
  params: { readonly organizationId: string; readonly scope: 'CONTA' | 'INTEGRADOR'; readonly consumerAccountId: string | null; readonly blocked: boolean },
): Promise<void> {
  const managerId = await loadManagerId(tx, params.organizationId);
  if (params.scope === 'INTEGRADOR') {
    if (params.blocked) {
      await emitNotificationInTx(tx, {
        targetOrganizationId: params.organizationId, type: 'CLOSING_OVERDUE_OR_BLOCKED', title: 'Acesso bloqueado por pendência',
        body: 'Regularize o fechamento em aberto para restaurar o acesso.', href: '/painel/financeiro',
        entityType: 'Organization', entityId: params.organizationId, dedupeKey: `access:blocked:integrator:${params.organizationId}`, actorId: null,
      });
      await emitNotificationInTx(tx, {
        targetOrganizationId: null, type: 'CLOSING_OVERDUE_BLOCKED', title: 'Integrador bloqueado',
        body: 'Um integrador foi bloqueado por fechamento vencido.', href: '/painel/faturamento',
        entityType: 'Organization', entityId: params.organizationId, dedupeKey: `support:integrator-blocked:${params.organizationId}`, actorId: null,
      });
    } else {
      await resolveNotificationsInTx(tx, { targetOrganizationId: params.organizationId, dedupeKey: `access:blocked:integrator:${params.organizationId}`, resolvedBy: null });
    }
    if (managerId) {
      await emitNotificationInTx(tx, {
        targetOrganizationId: managerId, type: 'INTEGRATOR_ACCESS_CHANGED',
        title: params.blocked ? 'Integrador bloqueado' : 'Integrador desbloqueado',
        body: params.blocked ? 'Um integrador da carteira foi bloqueado por atraso.' : 'Um integrador da carteira teve o acesso liberado.',
        href: '/painel/saude-financeira', entityType: 'Organization', entityId: params.organizationId,
        dedupeKey: `gestor:integrator-access:${params.organizationId}:${params.blocked ? 'blocked' : 'released'}`, actorId: null,
      });
    }
    return;
  }
  await emitNotificationInTx(tx, {
    targetOrganizationId: params.organizationId, type: 'LICENSE_STATUS_CHANGED',
    title: params.blocked ? 'Licenças bloqueadas por inadimplência' : 'Licenças reativadas',
    body: params.blocked ? 'Conta de cliente bloqueada por cobrança em atraso.' : 'Conta de cliente liberada após quitação.',
    href: params.consumerAccountId ? `/painel/consumidores/${params.consumerAccountId}` : '/painel/consumidores',
    entityType: 'ConsumerAccount', entityId: params.consumerAccountId,
    dedupeKey: `account:license-status:${params.consumerAccountId ?? params.organizationId}:${params.blocked ? 'b' : 'r'}`, actorId: null,
  });
  if (params.blocked && managerId) {
    // Sigilo comercial F39: sem valor cobrado pelo integrador nem dados de INTEGRADOR_ASAAS.
    await emitNotificationInTx(tx, {
      targetOrganizationId: managerId, type: 'CONSUMER_DELINQUENCY_ALERT', title: 'Cliente de integrador com inadimplência',
      body: 'Uma conta atendida por integrador da carteira está em atraso.', href: '/painel/saude-financeira',
      entityType: 'Organization', entityId: params.organizationId, dedupeKey: `gestor:consumer-delinquency:${params.consumerAccountId ?? params.organizationId}`, actorId: null,
    });
  }
}

export async function notifyClosingReportOverdue(tx: TenantTransaction, params: { readonly reportId: string; readonly organizationId: string }): Promise<void> {
  await emitNotificationInTx(tx, {
    targetOrganizationId: params.organizationId, type: 'CLOSING_OVERDUE_OR_BLOCKED', title: 'Fechamento mensal vencido',
    body: 'O prazo de pagamento do fechamento venceu. Quite para evitar bloqueio.', href: '/painel/financeiro',
    entityType: 'ClosingReport', entityId: params.reportId, dedupeKey: `closing:overdue:${params.reportId}`, actorId: null,
  });
  await emitNotificationInTx(tx, {
    targetOrganizationId: null, type: 'CLOSING_OVERDUE_BLOCKED', title: 'Fechamento vencido',
    body: 'Um relatório de fechamento atingiu vencimento sem quitação.', href: '/painel/faturamento',
    entityType: 'ClosingReport', entityId: params.reportId, dedupeKey: `support:closing-overdue:${params.reportId}`, actorId: null,
  });
}

export async function notifyAsaasEventAnomaly(tx: TenantTransaction, params: { readonly eventId: string; readonly outcome: string }): Promise<void> {
  await emitNotificationInTx(tx, {
    targetOrganizationId: null, type: 'ASAAS_EVENT_ANOMALY', title: `Alerta Asaas (${params.outcome})`,
    body: 'Evento recebido com falha ou divergência de valor. Verifique em Auditoria.', href: '/painel/auditoria',
    entityType: 'AsaasEvent', dedupeKey: `asaas:anomaly:${params.eventId}`, actorId: null,
  });
}

export async function notifyIntegratorAsaasPaid(tx: TenantTransaction, params: { readonly chargeId: string; readonly organizationId: string }): Promise<void> {
  const remaining = typeof tx.charge?.count === 'function'
    ? await tx.charge.count({ where: { organizationId: params.organizationId, channel: 'INTEGRADOR_ASAAS', deletedAt: null, status: { in: ['EMITIDA', 'VENCIDA'] }, OR: [{ asaasInvoiceUrl: null }, { dueDate: { lt: new Date() } }] } })
    : 0;
  if (remaining === 0) {
    await resolveNotificationsInTx(tx, { targetOrganizationId: params.organizationId, dedupeKey: `integrator-asaas:pending-links:${params.organizationId}`, resolvedBy: null });
  }
  await emitNotificationInTx(tx, {
    targetOrganizationId: params.organizationId, type: 'INTEGRATOR_ASAAS_PAID', title: 'Pagamento recebido no Asaas próprio',
    body: 'Uma parcela de cliente foi confirmada no seu Asaas.', href: '/painel/financeiro',
    entityType: 'Charge', entityId: params.chargeId, dedupeKey: `integrator-asaas:paid:${params.chargeId}`, actorId: null,
  });
}

export async function notifyIntegratorAsaasStatus(tx: TenantTransaction, params: { readonly organizationId: string; readonly status: string }): Promise<void> {
  if (params.status === 'CONNECTED') {
    await resolveNotificationsInTx(tx, { targetOrganizationId: params.organizationId, dedupeKey: `integrator-asaas:error:${params.organizationId}`, resolvedBy: null });
    return;
  }
  if (params.status === 'INVALID_KEY' || params.status === 'WEBHOOK_ERROR') {
    await emitNotificationInTx(tx, {
      targetOrganizationId: params.organizationId, type: 'INTEGRATOR_ASAAS_ERROR', title: 'Atenção na conexão Asaas',
      body: 'Reconecte sua conta Asaas para manter cobranças e webhooks ativos.', href: '/painel/integracoes',
      entityType: 'IntegratorAsaasAccount', dedupeKey: `integrator-asaas:error:${params.organizationId}`, actorId: null,
    });
  }
}
