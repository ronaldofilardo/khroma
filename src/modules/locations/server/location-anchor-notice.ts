import type { TenantTransaction } from '@/server/tenant-transaction';
import { emitNotificationInTx } from '@/modules/notifications/server/notification-emitter';
import type { LocationCheckinOutcome } from '../domain/location-types';

export const GPS_ANCHOR_WARNING_MESSAGE =
  'Equipamento ativado em modo interno/sem sinal. Registre a âncora GPS na entrada/fachada do local assim que possível.';

export async function emitGpsAnchorPendingNoticeIfNeeded(
  tx: TenantTransaction,
  params: {
    readonly organizationId: string;
    readonly consumerAccountId: string;
    readonly locationId: string;
    readonly locationName: string;
    readonly hasAnchorCoords: boolean;
    readonly outcome: LocationCheckinOutcome;
    readonly actorId: string;
  },
): Promise<{ readonly gpsAnchorPending: boolean; readonly gpsAnchorWarning: string | null }> {
  const isNoGpsOutcome =
    params.outcome === 'INTERNAL_QR_ONLY' || params.outcome === 'NO_SIGNAL_EXCEPTION';
  if (params.hasAnchorCoords || !isNoGpsOutcome) {
    return { gpsAnchorPending: false, gpsAnchorWarning: null };
  }

  await emitNotificationInTx(tx, {
    targetOrganizationId: params.organizationId,
    type: 'LOCATION_VALIDATION_DUE',
    title: 'Âncora GPS pendente no local',
    body: `O local "${params.locationName}" teve ativação sem GPS. Registre a âncora GPS na entrada ou fachada.`,
    href: `/painel/consumidores/${params.consumerAccountId}`,
    entityType: 'InstallationLocation',
    entityId: params.locationId,
    dedupeKey: `location:anchor-pending:${params.locationId}`,
    actorId: params.actorId,
  });

  return {
    gpsAnchorPending: true,
    gpsAnchorWarning: GPS_ANCHOR_WARNING_MESSAGE,
  };
}
