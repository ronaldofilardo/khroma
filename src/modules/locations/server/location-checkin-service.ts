import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import { isUniqueConstraintError } from '@/server/persistence-errors';
import type { Session } from '@/server/session';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { isOfflineCheckinExpired } from '../domain/checkin-validation-rules';
import { calculateDistanceMeters, findCloserLocation } from '../domain/haversine-distance';
import { recordLocationCheckinSchema } from '../location-schemas';
import { getGeolocationPolicy } from './geolocation-policy-service';
import { evaluateAssetsForCheckin, persistCheckinAndSyncAssets } from './location-checkin-persist';
import { resolveCheckinTargets } from './location-checkin-resolve';
import { listAccountAnchoredLocations } from './location-repository';
import { resolveLocationNotificationsOnCheckin } from './location-notification-hooks';
import { emitGpsAnchorPendingNoticeIfNeeded } from './location-anchor-notice';
import { findIdempotentCheckinResult } from './location-checkin-idempotency';

const MAX_FUTURE_CLOCK_SKEW_MS = 5 * 60 * 1000;

type Coords = { readonly latitude: number; readonly longitude: number } | null;

function toCoords(latitude: unknown, longitude: unknown): Coords {
  if (latitude === null || latitude === undefined || longitude === null || longitude === undefined) return null;
  return { latitude: Number(latitude), longitude: Number(longitude) };
}

async function computeProximity(
  tx: Parameters<typeof listAccountAnchoredLocations>[0],
  params: { readonly organizationId: string; readonly consumerAccountId: string; readonly locationId: string; readonly noSignal: boolean; readonly reading: Coords; readonly anchor: Coords },
) {
  if (params.noSignal || !params.reading || !params.anchor) return { distanceMeters: null as number | null, closerLocationWarning: null };
  const distanceMeters = calculateDistanceMeters(params.reading, params.anchor);
  const rawAnchors = await listAccountAnchoredLocations(tx, params.organizationId, params.consumerAccountId);
  const anchors = rawAnchors.map((loc) => ({ id: loc.id, name: loc.name, latitude: Number(loc.latitude), longitude: Number(loc.longitude), radiusMeters: loc.radiusMeters }));
  return { distanceMeters, closerLocationWarning: findCloserLocation(params.reading, params.locationId, anchors) };
}

function buildAssetCoords(
  kind: 'REGISTER' | 'VALIDATE', noSignal: boolean, reading: Coords, accuracyMeters: number | null | undefined,
  location: { readonly latitude: { toString(): string } | number | null; readonly longitude: { toString(): string } | number | null; readonly accuracyMeters: number | null },
) {
  if (kind === 'REGISTER' && !noSignal && reading !== null) return { latitude: reading.latitude, longitude: reading.longitude, accuracyMeters: accuracyMeters ?? null };
  return { latitude: location.latitude, longitude: location.longitude, accuracyMeters: location.accuracyMeters };
}

async function maybeAnchorLocation(
  tx: Parameters<typeof listAccountAnchoredLocations>[0], session: Session, now: Date,
  params: { readonly kind: 'REGISTER' | 'VALIDATE'; readonly noSignal: boolean; readonly reading: Coords; readonly anchor: Coords; readonly accuracyMeters?: number | null; readonly locationId: string },
) {
  if (params.kind !== 'REGISTER' || params.noSignal || params.reading === null || params.anchor !== null) return;
  await tx.installationLocation.update({
    where: { id: params.locationId },
    data: { latitude: params.reading.latitude, longitude: params.reading.longitude, accuracyMeters: params.accuracyMeters ?? null, anchoredAt: now, anchoredBy: session.userId, updatedBy: session.userId },
  });
}

export async function recordLocationCheckin(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'location:checkin');
  if (session.scope !== 'INTEGRADOR' && session.scope !== 'FUNCIONARIO') throw new ForbiddenError('Check-in restrito à equipe do Integrador.');
  const parsed = recordLocationCheckinSchema.safeParse(rawInput);
  if (!parsed.success) throw new ValidationError('Dados inválidos para check-in de localização.', parsed.error.flatten().fieldErrors);
  const payload = parsed.data;
  const now = new Date();
  const capturedAt = payload.capturedAt ? new Date(payload.capturedAt) : now;
  if (capturedAt.getTime() > now.getTime() + MAX_FUTURE_CLOCK_SKEW_MS) {
    throw new ValidationError('Horário do check-in não pode estar no futuro.');
  }

  try {
    return await executeTenantTransaction(session, 'location:checkin', async (tx) => {
      const duplicate = await findIdempotentCheckinResult(tx, session.organizationId, payload.clientEventId);
      if (duplicate) return duplicate;
      const policy = await getGeolocationPolicy(tx);
      if (payload.wasOffline && isOfflineCheckinExpired(capturedAt, now, policy.offlineQueueMaxHours)) {
        throw new ValidationError(`Check-in offline expirado (prazo máximo de ${policy.offlineQueueMaxHours}h).`);
      }
      const targetIds = payload.entries.map((entry) => entry.contractItemId);
      const { location, point } = await resolveCheckinTargets(tx, session, payload, policy);
      const assets = await tx.contractItem.findMany({
        where: { id: { in: [...targetIds] }, organizationId: session.organizationId, consumerAccountId: payload.consumerAccountId, deletedAt: null },
        select: { id: true, equipmentKitId: true, installationPointId: true, requireStrongProof: true, installedAt: true, installedBy: true },
      });
      if (assets.length !== new Set(targetIds).size) throw new NotFoundError('Um ou mais equipamentos não pertencem a este cliente.');
      const reading = toCoords(payload.latitude, payload.longitude);
      const anchor = toCoords(location.latitude, location.longitude);
      const { distanceMeters, closerLocationWarning } = await computeProximity(tx, { organizationId: session.organizationId, consumerAccountId: payload.consumerAccountId, locationId: location.id, noSignal: payload.noSignal, reading, anchor });
      const isIndoor = Boolean(point?.isIndoor);
      const evaluation = evaluateAssetsForCheckin({ assets, payload, isIndoor, targetPointId: point?.id ?? null, radiusMeters: location.radiusMeters, distanceMeters, policy });
      await maybeAnchorLocation(tx, session, now, { kind: payload.kind, noSignal: payload.noSignal, reading, anchor, accuracyMeters: payload.accuracyMeters, locationId: location.id });
      const assetCoords = buildAssetCoords(payload.kind, payload.noSignal, reading, payload.accuracyMeters, location);
      const saved = await persistCheckinAndSyncAssets(tx, { session, payload, assets, reasonByAsset: evaluation.reasonByAsset, outcome: evaluation.outcome, locationId: location.id, addressSnapshot: location.addressSnapshot, pointId: point?.id ?? null, isIndoor, distanceMeters, assetCoords, now, capturedAt });
      await resolveLocationNotificationsOnCheckin(tx, { organizationId: session.organizationId, consumerAccountId: payload.consumerAccountId, kind: payload.kind, actorId: session.userId });
      const hasAnchorAfterCheckin = anchor !== null || (payload.kind === 'REGISTER' && !payload.noSignal && reading !== null);
      const anchorNotice = await emitGpsAnchorPendingNoticeIfNeeded(tx, { organizationId: session.organizationId, consumerAccountId: payload.consumerAccountId, locationId: location.id, locationName: location.name, hasAnchorCoords: hasAnchorAfterCheckin, outcome: evaluation.outcome, actorId: session.userId });
      return { checkinId: saved.checkinId, outcome: evaluation.outcome, distanceMeters, closerLocationWarning, gpsAnchorPending: anchorNotice.gpsAnchorPending, gpsAnchorWarning: anchorNotice.gpsAnchorWarning, updatedItemIds: assets.map((asset) => asset.id) };
    });
  } catch (error) {
    if (!payload.clientEventId || !isUniqueConstraintError(error)) throw error;
    const replay = await executeTenantTransaction(session, 'location:checkin', (tx) => findIdempotentCheckinResult(tx, session.organizationId, payload.clientEventId));
    if (replay) return replay;
    throw error;
  }
}
