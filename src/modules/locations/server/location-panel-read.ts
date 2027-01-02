import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import type { GeolocationPolicyValues } from '@/modules/locations/domain/location-types';
import { getGeolocationPolicy } from './geolocation-policy-service';
import { listAccountLocations } from './location-repository';

type SerializedLocationDto = {
  readonly id: string;
  readonly name: string;
  readonly latitude: number | null;
  readonly longitude: number | null;
  readonly accuracyMeters: number | null;
  readonly radiusMeters: number;
  readonly addressSnapshot: string | null;
  readonly expiresAt: string | null;
  readonly subdivisions: readonly { readonly id: string; readonly name: string; readonly kind: string }[];
  readonly points: readonly { readonly id: string; readonly subdivisionId: string | null; readonly name: string; readonly isIndoor: boolean }[];
};

export async function getAccountLocationsPanel(
  session: Session,
  consumerAccountId: string,
): Promise<{ readonly locations: readonly SerializedLocationDto[]; readonly policy: GeolocationPolicyValues }> {
  assertAuthorized(session, 'location:read');
  return executeTenantTransaction(session, 'location:read', async (tx) => {
    const account = await tx.consumerAccount.findFirst({
      where: { id: consumerAccountId, deletedAt: null },
      select: { organizationId: true },
    });
    const policy = await getGeolocationPolicy(tx);
    if (!account) return { locations: [], policy };
    const rawLocations = await listAccountLocations(tx, account.organizationId, consumerAccountId);
    const locations: SerializedLocationDto[] = rawLocations.map((loc) => ({
      id: loc.id,
      name: loc.name,
      latitude: loc.latitude !== null ? Number(loc.latitude) : null,
      longitude: loc.longitude !== null ? Number(loc.longitude) : null,
      accuracyMeters: loc.accuracyMeters,
      radiusMeters: loc.radiusMeters,
      addressSnapshot: loc.addressSnapshot,
      expiresAt: loc.expiresAt ? loc.expiresAt.toISOString() : null,
      subdivisions: loc.subdivisions.map((sub) => ({ id: sub.id, name: sub.name, kind: sub.kind })),
      points: loc.points.map((pt) => ({ id: pt.id, subdivisionId: pt.subdivisionId, name: pt.name, isIndoor: pt.isIndoor })),
    }));
    return { locations, policy };
  });
}
