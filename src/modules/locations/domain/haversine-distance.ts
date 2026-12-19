import type { Coordinates, LocationAnchorView } from './location-types';

const EARTH_RADIUS_METERS = 6371000;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

export function calculateDistanceMeters(origin: Coordinates, target: Coordinates): number {
  const deltaLat = toRadians(target.latitude - origin.latitude);
  const deltaLon = toRadians(target.longitude - origin.longitude);
  const originLat = toRadians(origin.latitude);
  const targetLat = toRadians(target.latitude);

  const sinLat = Math.sin(deltaLat / 2);
  const sinLon = Math.sin(deltaLon / 2);
  const haversine =
    sinLat * sinLat + Math.cos(originLat) * Math.cos(targetLat) * sinLon * sinLon;
  const centralAngle = 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
  return Math.round(EARTH_RADIUS_METERS * centralAngle * 10) / 10;
}

export function findCloserLocation(
  reading: Coordinates,
  targetLocationId: string,
  anchors: readonly LocationAnchorView[],
): { readonly locationId: string; readonly name: string; readonly distanceMeters: number } | null {
  const targetAnchor = anchors.find((anchor) => anchor.id === targetLocationId);
  if (!targetAnchor) return null;

  let bestMatch: { readonly locationId: string; readonly name: string; readonly distanceMeters: number } | null = null;
  let minDistance = calculateDistanceMeters(reading, targetAnchor);

  for (const anchor of anchors) {
    if (anchor.id === targetLocationId) continue;
    const distance = calculateDistanceMeters(reading, anchor);
    if (distance < minDistance) {
      minDistance = distance;
      bestMatch = { locationId: anchor.id, name: anchor.name, distanceMeters: distance };
    }
  }
  return bestMatch;
}
