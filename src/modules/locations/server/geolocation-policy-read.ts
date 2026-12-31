import { assertAuthorized } from '@/server/authorize';
import { getCachedGeolocationPolicy } from '@/server/global-config-cache';
import type { Session } from '@/server/session';
import type { GeolocationPolicyValues } from '../domain/location-types';

export async function getSupportGeolocationPolicy(
  session: Session,
): Promise<GeolocationPolicyValues> {
  assertAuthorized(session, 'config:read');
  return getCachedGeolocationPolicy();
}
