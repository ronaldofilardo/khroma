import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import type { GeolocationPolicyValues } from '../domain/location-types';
import { getGeolocationPolicy } from './geolocation-policy-service';

export async function getSupportGeolocationPolicy(
  session: Session,
): Promise<GeolocationPolicyValues> {
  assertAuthorized(session, 'config:read');
  return executeTenantTransaction(session, 'config:read', (tx) => getGeolocationPolicy(tx));
}
