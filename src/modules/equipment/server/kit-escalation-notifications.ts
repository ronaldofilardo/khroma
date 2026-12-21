import type { TenantTransaction } from '@/server/tenant-transaction';
import { emitNotificationInTx, resolveNotificationsInTx } from '@/modules/notifications/server/notification-emitter';

type EscalatedKitEntry = { readonly id: string; readonly quantity: number };

type KitEscalatedParams = {
  readonly originRequestId: string;
  readonly originRequestCode: string;
  readonly requesterOrgId: string;
  readonly gestorOrgId: string;
  readonly createdEntries: readonly EscalatedKitEntry[];
  readonly actorId: string;
};

export async function notifyKitShortageEscalated(
  tx: TenantTransaction,
  params: KitEscalatedParams,
): Promise<void> {
  await resolveNotificationsInTx(tx, {
    targetOrganizationId: params.gestorOrgId,
    dedupeKey: `equipment:request:${params.originRequestId}`,
    resolvedBy: params.actorId,
  });

  for (const entry of params.createdEntries) {
    await emitNotificationInTx(tx, {
      targetOrganizationId: null,
      type: 'EQUIPMENT_REQUEST_ESCALATED',
      title: 'Faltantes de kit encaminhados ao suporte',
      body: `Gestor encaminhou ${entry.quantity} unidade(s) do kit ${params.originRequestCode} para o estoque central.`,
      href: '/painel/distribuicao?tab=dispatch',
      entityType: 'EquipmentRequest',
      entityId: entry.id,
      dedupeKey: `equipment:request:${entry.id}`,
      groupCount: entry.quantity,
      actorId: params.actorId,
    });
  }

  const totalUnits = params.createdEntries.reduce((sum, entry) => sum + entry.quantity, 0);
  await emitNotificationInTx(tx, {
    targetOrganizationId: params.requesterOrgId,
    type: 'EQUIPMENT_REQUEST_UPDATED',
    title: 'Pedido de kit encaminhado ao suporte',
    body: `Os faltantes do seu kit ${params.originRequestCode} (${totalUnits} un) foram solicitados ao Suporte Central.`,
    href: '/painel/equipamentos',
    entityType: 'EquipmentRequest',
    entityId: params.originRequestId,
    dedupeKey: `equipment:request-escalated:${params.originRequestId}`,
    groupCount: totalUnits,
    actorId: params.actorId,
  });
}
