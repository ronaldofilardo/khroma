import { recordAudit } from '@/server/audit';
import { assertAuthorized } from '@/server/authorize';
import { NotFoundError, ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';
import type { GeolocationPolicyValues } from '../domain/location-types';
import type { RecordLocationCheckinInput } from '../location-schemas';
import { findAccountLocationById, findPointForLocation } from './location-repository';

async function resolveLocation(
  tx: TenantTransaction, session: Session, payload: RecordLocationCheckinInput, policy: GeolocationPolicyValues,
) {
  if (payload.locationId) {
    const existing = await findAccountLocationById(tx, session.organizationId, payload.consumerAccountId, payload.locationId);
    if (!existing) throw new NotFoundError('Local de instalação não encontrado para este cliente.');
    return existing;
  }
  const trimmedName = payload.locationName?.trim() ?? '';
  if (trimmedName.length < 2) throw new ValidationError('Informe um nome válido para o local de instalação.');
  const existing = await tx.installationLocation.findFirst({
    where: { organizationId: session.organizationId, consumerAccountId: payload.consumerAccountId, deletedAt: null, name: { equals: trimmedName, mode: 'insensitive' } },
  });
  if (existing) return existing;
  assertAuthorized(session, 'location:create');
  const created = await tx.installationLocation.create({
    data: {
      organizationId: session.organizationId, consumerAccountId: payload.consumerAccountId,
      name: trimmedName, radiusMeters: policy.defaultPointRadiusMeters, createdBy: session.userId, updatedBy: session.userId,
    },
  });
  await recordAudit(tx, session.userId, session.organizationId, {
    action: 'CREATE_INSTALLATION_LOCATION', entityType: 'InstallationLocation', entityId: created.id,
    after: { consumerAccountId: payload.consumerAccountId, name: created.name, radiusMeters: created.radiusMeters, anchored: false },
  });
  return created;
}

async function resolveSubdivision(tx: TenantTransaction, session: Session, locationId: string, rawName?: string | null) {
  const trimmedName = rawName?.trim() ?? '';
  if (!trimmedName) return null;
  const existing = await tx.locationSubdivision.findFirst({
    where: { organizationId: session.organizationId, locationId, deletedAt: null, name: { equals: trimmedName, mode: 'insensitive' } },
  });
  if (existing) return existing;
  assertAuthorized(session, 'location:create');
  const created = await tx.locationSubdivision.create({
    data: { organizationId: session.organizationId, locationId, name: trimmedName, kind: 'OUTRO', sortOrder: 0 },
  });
  await recordAudit(tx, session.userId, session.organizationId, {
    action: 'CREATE_LOCATION_SUBDIVISION', entityType: 'LocationSubdivision', entityId: created.id,
    after: { locationId, name: created.name, kind: created.kind },
  });
  return created;
}

async function resolvePoint(
  tx: TenantTransaction, session: Session, locationId: string, subdivisionId: string | null, payload: RecordLocationCheckinInput,
) {
  if (payload.pointId) {
    const existing = await findPointForLocation(tx, session.organizationId, locationId, payload.pointId);
    if (!existing) throw new NotFoundError('Ponto de instalação não pertence a este local.');
    return existing;
  }
  const trimmedName = payload.pointName?.trim() ?? '';
  if (!trimmedName) return null;
  const existing = await tx.installationPoint.findFirst({
    where: { organizationId: session.organizationId, locationId, deletedAt: null, name: { equals: trimmedName, mode: 'insensitive' } },
  });
  if (existing) return existing;
  assertAuthorized(session, 'location:create');
  const created = await tx.installationPoint.create({
    data: { organizationId: session.organizationId, locationId, subdivisionId, name: trimmedName, isIndoor: Boolean(payload.isIndoor) },
  });
  await recordAudit(tx, session.userId, session.organizationId, {
    action: 'CREATE_INSTALLATION_POINT', entityType: 'InstallationPoint', entityId: created.id,
    after: { locationId, subdivisionId, name: created.name, isIndoor: created.isIndoor },
  });
  return created;
}

export async function resolveCheckinTargets(
  tx: TenantTransaction, session: Session, payload: RecordLocationCheckinInput, policy: GeolocationPolicyValues,
) {
  const location = await resolveLocation(tx, session, payload, policy);
  const subdivision = await resolveSubdivision(tx, session, location.id, payload.subdivisionName);
  const point = await resolvePoint(tx, session, location.id, subdivision?.id ?? null, payload);
  return { location, point };
}
