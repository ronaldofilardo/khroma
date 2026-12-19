import leaflet from 'leaflet';
import type { MapPinSeverity } from '@/modules/equipment/domain/equipment-map-types';

const ALLOWED_SEVERITIES: Record<MapPinSeverity, string> = {
  danger: 'khroma-map-pin--danger',
  pending: 'khroma-map-pin--pending',
  active: 'khroma-map-pin--active',
  transit: 'khroma-map-pin--transit',
  neutral: 'khroma-map-pin--neutral',
};

/** Renderiza apenas contador numérico e classes estáticas (anti-XSS R-46). */
export function createPinDivIcon(count: number, severity: MapPinSeverity): leaflet.DivIcon {
  const safeCount = Math.max(0, Math.trunc(count));
  const toneClass = ALLOWED_SEVERITIES[severity];
  return leaflet.divIcon({
    className: 'khroma-map-pin-wrapper',
    html: `<span class="khroma-map-pin ${toneClass}">${safeCount}</span>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

export function createClusterDivIcon(count: number, severity: MapPinSeverity): leaflet.DivIcon {
  const safeCount = Math.max(0, Math.trunc(count));
  const toneClass = ALLOWED_SEVERITIES[severity];
  return leaflet.divIcon({
    className: 'khroma-map-pin-wrapper',
    html: `<span class="khroma-map-cluster ${toneClass}">${safeCount}</span>`,
    iconSize: [38, 38],
    iconAnchor: [19, 19],
  });
}
