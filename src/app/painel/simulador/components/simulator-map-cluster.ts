import leaflet from 'leaflet';
import Supercluster, { type PointFeature } from 'supercluster';
import type { MapPinDto, MapPinSeverity } from '@/modules/equipment/domain/equipment-map-types';
import { createClusterDivIcon, createPinDivIcon } from './simulator-map-icons';
import { MAP_SEVERITY_ORDER } from './simulator-map-labels';

export type PinProps = {
  readonly pinKey: string;
  readonly severity: MapPinSeverity;
  readonly count: number;
};

export type ClusterProps = {
  severityRank: number;
  total: number;
};

const SEVERITY_RANK_MAP: Record<MapPinSeverity, number> = {
  danger: 4,
  pending: 3,
  active: 2,
  transit: 1,
  neutral: 0,
};

function rankToSeverity(rank: number): MapPinSeverity {
  return MAP_SEVERITY_ORDER.find((sev) => SEVERITY_RANK_MAP[sev] === rank) ?? 'neutral';
}

export function buildClusterIndex(pins: readonly MapPinDto[]) {
  const index = new Supercluster<PinProps, ClusterProps>({
    radius: 48,
    maxZoom: 16,
    map: (props) => ({ severityRank: SEVERITY_RANK_MAP[props.severity], total: props.count }),
    reduce: (accum, props) => {
      accum.severityRank = Math.max(accum.severityRank, props.severityRank);
      accum.total += props.total;
    },
  });
  const features: PointFeature<PinProps>[] = pins.map((pin) => ({
    type: 'Feature',
    properties: { pinKey: pin.pinKey, severity: pin.severity, count: pin.totalEquipments },
    geometry: { type: 'Point', coordinates: [pin.longitude, pin.latitude] },
  }));
  index.load(features);
  return index;
}

export function renderClusterLayer(
  map: leaflet.Map,
  layer: leaflet.LayerGroup,
  index: Supercluster<PinProps, ClusterProps>,
  onSelectPin: (pinKey: string) => void,
): void {
  layer.clearLayers();
  const bounds = map.getBounds();
  const zoom = Math.round(map.getZoom());
  const clusters = index.getClusters(
    [bounds.getWest(), bounds.getSouth(), bounds.getEast(), bounds.getNorth()],
    zoom,
  );
  for (const feature of clusters) {
    const [lng, lat] = feature.geometry.coordinates;
    if (lat === undefined || lng === undefined) continue;
    if (feature.properties && 'cluster' in feature.properties && feature.properties.cluster) {
      const clusterId = feature.properties.cluster_id;
      const clusterProps = feature.properties as unknown as ClusterProps;
      const marker = leaflet.marker([lat, lng], {
        icon: createClusterDivIcon(clusterProps.total, rankToSeverity(clusterProps.severityRank)),
      });
      marker.on('click', () => map.setView([lat, lng], index.getClusterExpansionZoom(clusterId) ?? zoom + 2));
      marker.addTo(layer);
      continue;
    }
    const pinProps = feature.properties as PinProps;
    const marker = leaflet.marker([lat, lng], { icon: createPinDivIcon(pinProps.count, pinProps.severity) });
    marker.on('click', () => onSelectPin(pinProps.pinKey));
    marker.addTo(layer);
  }
}
