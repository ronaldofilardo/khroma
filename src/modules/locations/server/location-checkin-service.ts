import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { isOfflineCheckinExpired } from '../domain/checkin-validation-rules';
import { calculateDistanceMeters, findCloserLocation } from '../domain/haversine-distance';
import { recordLocationCheckinSchema } from '../location-schemas';
import { getGeolocationPolicy } from './geolocation-policy-service';
import { evaluateAssetsForCheckin, persistCheckinAndSyncAssets } from './location-checkin-persist';
import { findAccountLocationById, findPointForLocation, listAccountAnchoredLocations } from './location-repository';

function toCoords(latitude: unknown, longitude: unknown) {
  if (latitude === null || latitude === undefined || longitude === null || longitude === undefined) return null;
  return { latitude: Number(latitude), longitude: Number(longitude) };
}

async function computeProximity(
  tx: Parameters<typeof findAccountLocationById>[0],
  params: {
    readonly organizationId: string; readonly consumerAccountId: string; readonly locationId: string;
    readonly noSignal: boolean; readonly reading: ReturnType<typeof toCoords>; readonly anchor: ReturnType<typeof toCoords>;
  },
) {
  if (params.noSignal || !params.reading || !params.anchor) {
    return { distanceMeters: null as number | null, closerLocationWarning: null };
  }
  const distanceMeters = calculateDistanceMeters(params.reading, params.anchor);
  const rawAnchors = await listAccountAnchoredLocations(tx, params.organizationId, params.consumerAccountId);
  const anchors = rawAnchors.map((loc) => ({
    id: loc.id, name: loc.name, latitude: Number(loc.latitude), longitude: Number(loc.longitude), radiusMeters: loc.radiusMeters,
  }));
  const closerLocationWarning = findCloserLocation(params.reading, params.locationId, anchors);
  return { distanceMeters, closerLocationWarning };
}

async function loadCheckinScope(
  tx: Parameters<typeof findAccountLocationById>[0],
  session: Session,
  consumerAccountId: string,
  locationId: string,
  pointId: string | null | undefined,
  targetIds: readonly string[],
) {
  const location = await findAccountLocationById(tx, session.organizationId, consumerAccountId, locationId);
  if (!location) throw new NotFoundError('Local de instalação não encontrado para este cliente.');
  const point = pointId ? await findPointForLocation(tx, session.organizationId, location.id, pointId) : null;
  if (pointId && !point) throw new NotFoundError('Ponto de instalação não pertence a este local.');
  const assets = await tx.contractItem.findMany({
    where: { id: { in: [...targetIds] }, organizationId: session.organizationId, consumerAccountId, deletedAt: null },
    select: { id: true, installationPointId: true, requireStrongProof: true, installedAt: true, installedBy: true },
  });
  if (assets.length !== new Set(targetIds).size) throw new NotFoundError('Um ou mais equipamentos não pertencem a este cliente.');
  return { location, point, assets };
}

export async function recordLocationCheckin(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'location:checkin');
  if (session.scope !== 'INTEGRADOR') throw new ForbiddenError('Check-in restrito à equipe do Integrador.');
  const parsed = recordLocationCheckinSchema.safeParse(rawInput);
  if (!parsed.success) throw new ValidationError('Dados inválidos para check-in de localização.', parsed.error.flatten().fieldErrors);
  const payload = parsed.data;
  const now = new Date();
  const capturedAt = payload.capturedAt ? new Date(payload.capturedAt) : now;

  return executeTenantTransaction(session, 'location:checkin', async (tx) => {
    const policy = await getGeolocationPolicy(tx);
    if (payload.wasOffline && isOfflineCheckinExpired(capturedAt, now, policy.offlineQueueMaxHours)) {
      throw new ValidationError(`Check-in offline expirado (prazo máximo de ${policy.offlineQueueMaxHours}h).`);
    }
    const targetIds = payload.entries.map((entry) => entry.contractItemId);
    const { location, point, assets } = await loadCheckinScope(tx, session, payload.consumerAccountId, payload.locationId, payload.pointId, targetIds);
    const reading = toCoords(payload.latitude, payload.longitude);
    const anchor = toCoords(location.latitude, location.longitude);
    const { distanceMeters, closerLocationWarning } = await computeProximity(tx, {
      organizationId: session.organizationId, consumerAccountId: payload.consumerAccountId,
      locationId: location.id, noSignal: payload.noSignal, reading, anchor,
    });
    const evaluation = evaluateAssetsForCheckin({
      assets, payload, isIndoor: Boolean(point?.isIndoor), targetPointId: point?.id ?? null,
      radiusMeters: location.radiusMeters, distanceMeters, policy,
    });
    const shouldAnchor = payload.kind === 'REGISTER' && !payload.noSignal && reading !== null && anchor === null;
    const anchorData = shouldAnchor
      ? { latitude: reading.latitude, longitude: reading.longitude, accuracyMeters: payload.accuracyMeters ?? null }
      : { latitude: location.latitude, longitude: location.longitude, accuracyMeters: location.accuracyMeters };
    if (shouldAnchor) {
      await tx.installationLocation.update({
        where: { id: location.id },
        data: { ...anchorData, anchoredAt: now, anchoredBy: session.userId, updatedBy: session.userId },
      });
    }
    const saved = await persistCheckinAndSyncAssets(tx, {
      session, payload, assets, reasonByAsset: evaluation.reasonByAsset, outcome: evaluation.outcome,
      locationId: location.id, addressSnapshot: location.addressSnapshot, pointId: point?.id ?? null,
      isIndoor: Boolean(point?.isIndoor), distanceMeters, anchorData, now, capturedAt,
    });
    return { checkinId: saved.checkinId, outcome: evaluation.outcome, distanceMeters, closerLocationWarning, updatedItemIds: assets.map((asset) => asset.id) };
  });
}
