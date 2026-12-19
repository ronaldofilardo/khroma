import type { TenantTransaction } from '@/server/tenant-transaction';
import { evaluateLocationActivation } from '@/modules/locations/domain/activation-location-rules';

type CoordsCarrier = {
  readonly latitude?: unknown;
  readonly longitude?: unknown;
  readonly installationPoint?: {
    readonly location?: { readonly latitude?: unknown; readonly longitude?: unknown } | null;
  } | null;
};

export type LocationGateRecord = CoordsCarrier & {
  readonly equipmentKitId: string | null;
  readonly parentItem?: CoordsCarrier | null;
};

function hasDirectCoords(carrier: CoordsCarrier | null | undefined): boolean {
  if (!carrier) return false;
  if (carrier.latitude != null && carrier.longitude != null) return true;
  const loc = carrier.installationPoint?.location;
  return Boolean(loc && loc.latitude != null && loc.longitude != null);
}

export async function evaluateRecordLocationGate(
  tx: TenantTransaction,
  record: LocationGateRecord,
  consumerAccountId: string,
  locationBypassReason?: string | null,
): Promise<{ readonly allowed: boolean; readonly viaBypass: boolean }> {
  const hasOwn = hasDirectCoords(record);
  const hasParent = hasDirectCoords(record.parentItem);
  let hasKitAnchor = false;

  if (!hasOwn && !hasParent && record.equipmentKitId && typeof tx.contractItem?.findMany === 'function') {
    const kitPeers = await tx.contractItem.findMany({
      where: { equipmentKitId: record.equipmentKitId, consumerAccountId, deletedAt: null },
      select: {
        latitude: true,
        longitude: true,
        installationPoint: { select: { location: { select: { latitude: true, longitude: true } } } },
      },
    });
    hasKitAnchor = (Array.isArray(kitPeers) ? kitPeers : []).some((peer) => hasDirectCoords(peer));
  }

  return evaluateLocationActivation(
    {
      hasAnchoredLocation: hasOwn,
      parentHasAnchoredLocation: hasParent,
      kitHasAnchoredLocation: hasKitAnchor,
    },
    locationBypassReason,
  );
}
