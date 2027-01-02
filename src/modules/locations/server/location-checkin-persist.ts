import { ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { evaluateCheckin, pickHigherPriorityOutcome } from '../domain/checkin-validation-rules';
import type { GeolocationPolicyValues, LocationCheckinOutcome } from '../domain/location-types';
import type { RecordLocationCheckinInput } from '../location-schemas';
import { promotePendingLocationItemsOnCheckin } from './location-checkin-activation-hook';

type CheckinAssetRow = {
  readonly id: string;
  readonly equipmentKitId?: string | null;
  readonly installationPointId: string | null;
  readonly requireStrongProof: boolean;
  readonly installedAt: Date | null;
  readonly installedBy: string | null;
};

type AnchorSnapshot = {
  readonly latitude: { toString(): string } | number | null;
  readonly longitude: { toString(): string } | number | null;
  readonly accuracyMeters: number | null;
};

export function evaluateAssetsForCheckin(params: {
  readonly assets: readonly CheckinAssetRow[];
  readonly payload: RecordLocationCheckinInput;
  readonly isIndoor: boolean;
  readonly targetPointId: string | null;
  readonly radiusMeters: number;
  readonly distanceMeters: number | null;
  readonly policy: GeolocationPolicyValues;
}): { readonly outcome: LocationCheckinOutcome; readonly reasonByAsset: Map<string, string | null> } {
  const reasonByAsset = new Map(params.payload.entries.map((entry) => [entry.contractItemId, entry.relocationReason ?? null]));
  let outcome: LocationCheckinOutcome = 'VALID';
  for (const asset of params.assets) {
    const check = evaluateCheckin({
      kind: params.payload.kind, proofMethod: params.payload.proofMethod, requireStrongProof: asset.requireStrongProof,
      isIndoor: params.isIndoor, noSignal: params.payload.noSignal, accuracyMeters: params.payload.accuracyMeters ?? null,
      distanceMeters: params.distanceMeters, radiusMeters: params.radiusMeters, policy: params.policy, reason: params.payload.reason,
      previousPointId: asset.installationPointId, targetPointId: params.targetPointId, relocationReason: reasonByAsset.get(asset.id),
    });
    if (!check.allowed || !check.outcome) throw new ValidationError(check.rejectionMessage ?? 'Check-in rejeitado.');
    outcome = pickHigherPriorityOutcome(outcome, check.outcome);
  }
  return { outcome, reasonByAsset };
}

export async function persistCheckinAndSyncAssets(
  tx: TenantTransaction,
  params: {
    readonly session: Session; readonly payload: RecordLocationCheckinInput;
    readonly assets: readonly CheckinAssetRow[]; readonly reasonByAsset: Map<string, string | null>;
    readonly outcome: LocationCheckinOutcome; readonly locationId: string; readonly addressSnapshot: string | null;
    readonly pointId: string | null; readonly isIndoor: boolean; readonly distanceMeters: number | null;
    readonly assetCoords: AnchorSnapshot; readonly now: Date; readonly capturedAt: Date;
  },
): Promise<{ readonly checkinId: string }> {
  const { session, payload, now } = params;
  const latValue = params.assetCoords.latitude !== null ? Number(params.assetCoords.latitude) : null;
  const lngValue = params.assetCoords.longitude !== null ? Number(params.assetCoords.longitude) : null;
  const checkin = await tx.locationCheckin.create({
    data: {
      organizationId: session.organizationId, consumerAccountId: payload.consumerAccountId,
      locationId: params.locationId, pointId: params.pointId, kind: payload.kind, outcome: params.outcome,
      actorUserId: session.userId, accuracyMeters: payload.accuracyMeters ?? null, distanceMeters: params.distanceMeters,
      isIndoor: params.isIndoor, proofMethod: payload.proofMethod, reason: payload.reason ?? null,
      capturedAt: params.capturedAt, syncedAt: now, wasOffline: payload.wasOffline,
      ...(payload.clientEventId ? { clientEventId: payload.clientEventId } : {}),
      checkinItems: {
        create: params.assets.map((asset) => ({
          organizationId: session.organizationId, contractItemId: asset.id, proofMethod: payload.proofMethod,
          previousPointId: asset.installationPointId, relocationReason: params.reasonByAsset.get(asset.id) ?? null,
        })),
      },
    },
  });
  for (const asset of params.assets) {
    await tx.contractItem.update({
      where: { id: asset.id },
      data: {
        installationPointId: params.pointId ?? asset.installationPointId, lastLocationValidatedAt: now,
        lastLocationValidatedBy: session.userId, locationProofMethod: payload.proofMethod,
        installedAt: asset.installedAt ?? now, installedBy: asset.installedBy ?? session.userId,
        latitude: latValue, longitude: lngValue, accuracyMeters: params.assetCoords.accuracyMeters,
        addressSnapshot: params.addressSnapshot,
      },
    });
  }
  await recordAudit(tx, session.userId, session.organizationId, {
    action: 'RECORD_LOCATION_CHECKIN', entityType: 'LocationCheckin', entityId: checkin.id,
    after: { locationId: params.locationId, pointId: params.pointId, kind: payload.kind, outcome: params.outcome, proofMethod: payload.proofMethod, assetsCount: params.assets.length, wasOffline: payload.wasOffline },
  });
  await promotePendingLocationItemsOnCheckin(tx, {
    session, consumerAccountId: payload.consumerAccountId,
    checkedInAssets: params.assets.map((asset) => ({ id: asset.id, equipmentKitId: asset.equipmentKitId ?? null })),
    hasValidCoords: latValue !== null && lngValue !== null, outcome: params.outcome, now,
  });
  return { checkinId: checkin.id };
}
