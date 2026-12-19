import type { TenantTransaction } from '@/server/tenant-transaction';

export async function listAccountLocations(
  tx: TenantTransaction,
  organizationId: string,
  consumerAccountId: string,
) {
  return tx.installationLocation.findMany({
    where: { organizationId, consumerAccountId, deletedAt: null },
    orderBy: { createdAt: 'asc' },
    include: {
      subdivisions: {
        where: { deletedAt: null },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      },
      points: {
        where: { deletedAt: null },
        orderBy: { name: 'asc' },
      },
    },
  });
}

export async function listAccountAnchoredLocations(
  tx: TenantTransaction,
  organizationId: string,
  consumerAccountId: string,
) {
  return tx.installationLocation.findMany({
    where: {
      organizationId,
      consumerAccountId,
      deletedAt: null,
      latitude: { not: null },
      longitude: { not: null },
    },
    select: { id: true, name: true, latitude: true, longitude: true, radiusMeters: true },
  });
}

export async function findAccountLocationById(
  tx: TenantTransaction,
  organizationId: string,
  consumerAccountId: string,
  locationId: string,
) {
  return tx.installationLocation.findFirst({
    where: { id: locationId, organizationId, consumerAccountId, deletedAt: null },
  });
}

export async function findPointForLocation(
  tx: TenantTransaction,
  organizationId: string,
  locationId: string,
  pointId: string,
) {
  return tx.installationPoint.findFirst({
    where: { id: pointId, organizationId, locationId, deletedAt: null },
  });
}

export async function listAccountCheckins(
  tx: TenantTransaction,
  organizationId: string,
  consumerAccountId: string,
  take = 20,
) {
  return tx.locationCheckin.findMany({
    where: { organizationId, consumerAccountId },
    orderBy: { capturedAt: 'desc' },
    take,
    include: {
      location: { select: { id: true, name: true } },
      point: { select: { id: true, name: true } },
      checkinItems: {
        select: { contractItemId: true, proofMethod: true, previousPointId: true, relocationReason: true },
      },
    },
  });
}
