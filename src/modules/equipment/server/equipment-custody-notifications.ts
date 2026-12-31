import type { TenantTransaction } from '@/server/tenant-transaction';
import { emitNotificationInTx, resolveNotificationsInTx } from '@/modules/notifications/server/notification-emitter';
import { resolveOrgManagerIdInTx } from '@/modules/notifications/server/notification-manager-lookup';

type DispatchedParams = {
  readonly targetOrgId: string; readonly toDistributor: boolean; readonly count: number;
  readonly requestId?: string | null; readonly requestCode?: string | null;
  readonly isPartial?: boolean; readonly resolvedTargetOrgId?: string | null; readonly actorId: string;
};

type ReceiptConfirmedParams = {
  readonly stage: 'GESTOR' | 'INTEGRADOR'; readonly receiverOrgId: string;
  readonly originOrgId: string | null; readonly count: number; readonly actorId: string;
};

export async function notifyEquipmentDispatched(tx: TenantTransaction, params: DispatchedParams): Promise<void> {
  if (params.requestId && !params.isPartial) {
    await resolveNotificationsInTx(tx, { targetOrganizationId: params.resolvedTargetOrgId ?? null, dedupeKey: `equipment:request:${params.requestId}`, resolvedBy: params.actorId });
  }
  const dedupeKey = params.toDistributor ? `equipment:dispatch:gestor:${params.targetOrgId}` : `equipment:dispatch:integrator:${params.targetOrgId}`;
  const label = params.count === 1 ? '1 equipamento despachado' : `${params.count} equipamentos despachados`;
  const href = params.toDistributor ? '/painel/distribuicao' : '/painel/equipamentos';
  await emitNotificationInTx(tx, {
    targetOrganizationId: params.targetOrgId,
    type: params.toDistributor ? 'EQUIPMENT_DISPATCHED_GESTOR' : 'EQUIPMENT_DISPATCHED_INTEGRATOR',
    title: label, body: 'Confirme o recebimento físico dos equipamentos em trânsito.', href,
    entityType: params.requestId ? 'EquipmentRequest' : 'EquipmentInventory',
    entityId: params.requestId ?? null, dedupeKey, groupCount: params.count, actorId: params.actorId,
  });
  if (params.requestId) {
    const suffix = params.isPartial ? 'parcialmente atendido' : 'atendido';
    const title = params.requestCode ? `Pedido ${params.requestCode} ${suffix}` : `Pedido ${suffix}`;
    await emitNotificationInTx(tx, {
      targetOrganizationId: params.targetOrgId, type: 'EQUIPMENT_REQUEST_UPDATED', title,
      body: `${params.count} equipamento(s) foram despachados.`, href,
      entityType: 'EquipmentRequest', entityId: params.requestId,
      dedupeKey: `equipment:request-dispatch:${params.requestId}:${params.count}`,
      groupCount: params.count, actorId: params.actorId,
    });
  }
}

export async function notifyEquipmentReceiptConfirmed(tx: TenantTransaction, params: ReceiptConfirmedParams): Promise<void> {
  const dedupeKey = params.stage === 'GESTOR' ? `equipment:dispatch:gestor:${params.receiverOrgId}` : `equipment:dispatch:integrator:${params.receiverOrgId}`;
  await resolveNotificationsInTx(tx, { targetOrganizationId: params.receiverOrgId, dedupeKey, resolvedBy: params.actorId });
  if (params.stage !== 'INTEGRADOR') return;
  await emitNotificationInTx(tx, {
    targetOrganizationId: params.receiverOrgId, type: 'EQUIPMENT_AWAITING_INSTALL',
    title: `${params.count} equipamento(s) aguardando instalação`,
    body: 'Equipamentos recebidos e disponíveis para instalação na equipe.',
    href: '/painel/consumidores', entityType: 'EquipmentInventory',
    dedupeKey: `equipment:awaiting-install:${params.receiverOrgId}`, groupCount: params.count, actorId: params.actorId,
  });
  if (params.originOrgId) {
    await emitNotificationInTx(tx, {
      targetOrganizationId: params.originOrgId, type: 'EQUIPMENT_RECEIPT_CONFIRMED',
      title: `Recebimento confirmado (${params.count})`,
      body: `O integrador confirmou o recebimento de ${params.count} equipamento(s).`,
      href: '/painel/distribuicao', entityType: 'EquipmentInventory',
      dedupeKey: `equipment:receipt:${params.receiverOrgId}:${params.count}`, groupCount: params.count, actorId: params.actorId,
    });
  }
}

export async function notifyEquipmentRmaOpened(
  tx: TenantTransaction,
  params: { readonly oldSerial: string; readonly kitId: string; readonly actorId: string; readonly organizationId?: string; readonly managerId?: string | null },
): Promise<void> {
  await emitNotificationInTx(tx, {
    targetOrganizationId: null, type: 'EQUIPMENT_RMA_OPENED',
    title: `RMA aberto — ${params.oldSerial}`,
    body: `Equipamento serial ${params.oldSerial} substituído em kit e aguardando tratamento.`,
    href: '/painel/distribuicao', entityType: 'EquipmentKit', entityId: params.kitId,
    dedupeKey: `equipment:rma:${params.oldSerial}`, actorId: params.actorId,
  });
  const managerId = await resolveOrgManagerIdInTx(tx, params.organizationId, params.managerId);
  if (managerId) {
    await emitNotificationInTx(tx, {
      targetOrganizationId: managerId, type: 'GESTOR_PORTFOLIO_EQUIPMENT_ALERT',
      title: `RMA aberto — ${params.oldSerial}`,
      body: `Equipamento serial ${params.oldSerial} substituído em kit na sua carteira.`,
      href: '/painel/distribuicao', entityType: 'EquipmentKit', entityId: params.kitId,
      dedupeKey: `gestor:rma:${params.oldSerial}`, actorId: params.actorId,
    });
  }
}
