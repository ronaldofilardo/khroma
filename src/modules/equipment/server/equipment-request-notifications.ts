import type { TenantTransaction } from '@/server/tenant-transaction';
import { emitNotificationInTx, resolveNotificationsInTx } from '@/modules/notifications/server/notification-emitter';

type RequestCreatedParams = {
  readonly requestId: string;
  readonly requestCode: string;
  readonly destination: 'SUPORTE_CENTRAL' | 'GESTOR_DISTRIBUIDOR';
  readonly targetOrgId: string | null;
  readonly quantity: number;
  readonly actorId: string;
  readonly requesterOrgId?: string;
  readonly gestorOrgId?: string | null;
};

type RequestEscalatedParams = {
  readonly escalatedId: string;
  readonly originRequestId: string;
  readonly requesterOrgId: string;
  readonly gestorOrgId: string;
  readonly quantity: number;
  readonly actorId: string;
  readonly escalatedCode?: string;
  readonly originRequestCode?: string;
  readonly gestorName?: string;
  readonly requesterName?: string;
  readonly productLabel?: string;
};

type RequestClosedParams = {
  readonly requestId: string; readonly requestCode: string;
  readonly destination: 'SUPORTE_CENTRAL' | 'GESTOR_DISTRIBUIDOR';
  readonly targetOrgId: string | null; readonly requesterOrgId: string;
  readonly status: 'RECUSADO' | 'CANCELADO'; readonly actorId: string;
  readonly notifyRequester?: boolean;
};

function buildEscalatedSupportCopy(params: RequestEscalatedParams): { title: string; body: string } {
  const title = params.escalatedCode && params.gestorName
    ? `Pedido ${params.escalatedCode} — ${params.gestorName}`
    : params.gestorName ? `Pedido encaminhado — ${params.gestorName}` : 'Pedido encaminhado ao suporte';
  if (!params.productLabel) {
    return { title, body: `Gestor encaminhou ${params.quantity} unidade(s) para atendimento no estoque central.` };
  }
  const origin = params.originRequestCode ? ` · Origem: ${params.originRequestCode}` : '';
  const requester = params.requesterName ? ` (${params.requesterName})` : '';
  return { title, body: `${params.productLabel} (${params.quantity} un.)${origin}${requester}.` };
}

export async function notifyEquipmentRequestCreated(tx: TenantTransaction, params: RequestCreatedParams): Promise<void> {
  const isCentral = params.destination === 'SUPORTE_CENTRAL';
  if (!isCentral && !params.targetOrgId) return;
  await emitNotificationInTx(tx, {
    targetOrganizationId: isCentral ? null : params.targetOrgId,
    type: isCentral ? 'EQUIPMENT_REQUEST_CENTRAL' : 'EQUIPMENT_REQUEST_DISTRIBUTOR',
    title: isCentral ? `Pedido ${params.requestCode} no central` : `Pedido ${params.requestCode} recebido`,
    body: `${params.quantity} equipamento(s) aguardando atendimento.`,
    href: isCentral ? '/painel/distribuicao?tab=dispatch' : '/painel/distribuicao',
    entityType: 'EquipmentRequest', entityId: params.requestId,
    dedupeKey: `equipment:request:${params.requestId}`, groupCount: params.quantity, actorId: params.actorId,
  });
  if (isCentral && params.gestorOrgId && params.gestorOrgId !== params.requesterOrgId) {
    await emitNotificationInTx(tx, {
      targetOrganizationId: params.gestorOrgId,
      type: 'GESTOR_PORTFOLIO_EQUIPMENT_ALERT',
      title: `Pedido ${params.requestCode} enviado ao Suporte Central`,
      body: `${params.quantity} equipamento(s) solicitado(s) por integrador da sua carteira.`,
      href: '/painel/distribuicao', entityType: 'EquipmentRequest', entityId: params.requestId,
      dedupeKey: `gestor:equipment-request:${params.requestId}`, groupCount: params.quantity, actorId: params.actorId,
    });
  }
}

export async function notifyEquipmentRequestEscalated(tx: TenantTransaction, params: RequestEscalatedParams): Promise<void> {
  await resolveNotificationsInTx(tx, { targetOrganizationId: params.gestorOrgId, dedupeKey: `equipment:request:${params.originRequestId}`, resolvedBy: params.actorId });
  const copy = buildEscalatedSupportCopy(params);
  await emitNotificationInTx(tx, {
    targetOrganizationId: null, type: 'EQUIPMENT_REQUEST_ESCALATED', title: copy.title, body: copy.body,
    href: '/painel/distribuicao?tab=dispatch', entityType: 'EquipmentRequest', entityId: params.escalatedId,
    dedupeKey: `equipment:request:${params.escalatedId}`, groupCount: params.quantity, actorId: params.actorId,
  });
  await emitNotificationInTx(tx, {
    targetOrganizationId: params.requesterOrgId, type: 'EQUIPMENT_REQUEST_UPDATED',
    title: 'Pedido encaminhado ao suporte',
    body: `Seu pedido de ${params.quantity} unidade(s) foi encaminhado ao Suporte Central.`,
    href: '/painel/equipamentos', entityType: 'EquipmentRequest', entityId: params.originRequestId,
    dedupeKey: `equipment:request-escalated:${params.originRequestId}`, groupCount: params.quantity, actorId: params.actorId,
  });
}

export async function notifyEquipmentRequestClosed(tx: TenantTransaction, params: RequestClosedParams): Promise<void> {
  const targetOrganizationId = params.destination === 'SUPORTE_CENTRAL' ? null : params.targetOrgId;
  await resolveNotificationsInTx(tx, { targetOrganizationId, dedupeKey: `equipment:request:${params.requestId}`, resolvedBy: params.actorId });
  if (params.status === 'RECUSADO' || params.notifyRequester) {
    const label = params.status === 'RECUSADO' ? 'recusado' : 'cancelado';
    await emitNotificationInTx(tx, {
      targetOrganizationId: params.requesterOrgId,
      type: 'EQUIPMENT_REQUEST_UPDATED',
      title: `Pedido ${params.requestCode} ${label}`,
      body: `O pedido ${params.requestCode} foi ${label}.`,
      href: '/painel/equipamentos',
      entityType: 'EquipmentRequest',
      entityId: params.requestId,
      dedupeKey: `equipment:request-status:${params.requestId}:${params.status}`,
      actorId: params.actorId,
    });
  }
}
