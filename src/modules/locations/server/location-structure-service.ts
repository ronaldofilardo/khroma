import { assertAuthorized } from '@/server/authorize';
import { recordAudit } from '@/server/audit';
import { ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { isRadiusWithinLimit } from '../domain/checkin-validation-rules';
import {
  createLocationSchema,
  createPointSchema,
  createSubdivisionSchema,
} from '../location-schemas';
import { getGeolocationPolicy } from './geolocation-policy-service';

function ensureFieldScope(session: Session): void {
  if (session.scope !== 'INTEGRADOR' && session.scope !== 'FUNCIONARIO' && session.scope !== 'SUPORTE') {
    throw new ForbiddenError('Acesso não permitido para gestão de locais.');
  }
}

export async function createInstallationLocation(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'location:create');
  ensureFieldScope(session);
  const parsed = createLocationSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para criação de local.', parsed.error.flatten().fieldErrors);
  }
  const payload = parsed.data;
  return executeTenantTransaction(session, 'location:create', async (tx) => {
    const account = await tx.consumerAccount.findFirst({
      where: { id: payload.consumerAccountId, deletedAt: null },
      select: { id: true, organizationId: true },
    });
    if (!account) throw new NotFoundError('Cliente não encontrado.');
    const policy = await getGeolocationPolicy(tx);
    const radiusMeters = payload.radiusMeters ?? policy.defaultPointRadiusMeters;
    if (!isRadiusWithinLimit(radiusMeters, policy)) {
      throw new ValidationError(`Raio deve ficar entre 5m e ${policy.maxPointRadiusMeters}m.`);
    }
    const hasCoords = payload.latitude != null && payload.longitude != null;
    const now = new Date();
    const created = await tx.installationLocation.create({
      data: {
        organizationId: account.organizationId,
        consumerAccountId: account.id,
        name: payload.name,
        latitude: hasCoords ? payload.latitude : null,
        longitude: hasCoords ? payload.longitude : null,
        accuracyMeters: hasCoords ? (payload.accuracyMeters ?? null) : null,
        radiusMeters,
        addressSnapshot: payload.addressSnapshot ?? null,
        expiresAt: payload.expiresAt ? new Date(payload.expiresAt) : null,
        anchoredAt: hasCoords ? now : null,
        anchoredBy: hasCoords ? session.userId : null,
        createdBy: session.userId,
        updatedBy: session.userId,
      },
    });
    await recordAudit(tx, session.userId, account.organizationId, {
      action: 'CREATE_INSTALLATION_LOCATION', entityType: 'InstallationLocation', entityId: created.id,
      after: { consumerAccountId: account.id, name: created.name, radiusMeters, anchored: hasCoords },
    });
    return created;
  });
}

export async function createLocationSubdivision(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'location:create');
  ensureFieldScope(session);
  const parsed = createSubdivisionSchema.safeParse(rawInput);
  if (!parsed.success) throw new ValidationError('Dados inválidos para subdivisão.', parsed.error.flatten().fieldErrors);
  const payload = parsed.data;
  return executeTenantTransaction(session, 'location:create', async (tx) => {
    const location = await tx.installationLocation.findFirst({ where: { id: payload.locationId, deletedAt: null }, select: { id: true, organizationId: true } });
    if (!location) throw new NotFoundError('Local de instalação não encontrado.');
    const created = await tx.locationSubdivision.create({ data: { organizationId: location.organizationId, locationId: location.id, name: payload.name, kind: payload.kind, sortOrder: payload.sortOrder } });
    await recordAudit(tx, session.userId, location.organizationId, { action: 'CREATE_LOCATION_SUBDIVISION', entityType: 'LocationSubdivision', entityId: created.id, after: { locationId: location.id, name: created.name, kind: created.kind } });
    return created;
  });
}

export async function createInstallationPoint(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'location:create');
  ensureFieldScope(session);
  const parsed = createPointSchema.safeParse(rawInput);
  if (!parsed.success) throw new ValidationError('Dados inválidos para ponto de instalação.', parsed.error.flatten().fieldErrors);
  const payload = parsed.data;
  return executeTenantTransaction(session, 'location:create', async (tx) => {
    const location = await tx.installationLocation.findFirst({ where: { id: payload.locationId, deletedAt: null }, select: { id: true, organizationId: true } });
    if (!location) throw new NotFoundError('Local de instalação não encontrado.');
    if (payload.subdivisionId) {
      const sub = await tx.locationSubdivision.findFirst({ where: { id: payload.subdivisionId, locationId: location.id, deletedAt: null }, select: { id: true } });
      if (!sub) throw new NotFoundError('Subdivisão não pertence a este local.');
    }
    const created = await tx.installationPoint.create({ data: { organizationId: location.organizationId, locationId: location.id, subdivisionId: payload.subdivisionId ?? null, name: payload.name, isIndoor: payload.isIndoor } });
    await recordAudit(tx, session.userId, location.organizationId, { action: 'CREATE_INSTALLATION_POINT', entityType: 'InstallationPoint', entityId: created.id, after: { locationId: location.id, subdivisionId: created.subdivisionId, name: created.name, isIndoor: created.isIndoor } });
    return created;
  });
}
