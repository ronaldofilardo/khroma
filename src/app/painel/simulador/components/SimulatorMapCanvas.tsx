'use client';

import 'leaflet/dist/leaflet.css';
import './simulator-map.css';
import { useEffect, useRef } from 'react';
import leaflet from 'leaflet';
import Supercluster, { type PointFeature } from 'supercluster';
import type { MapPinDto, MapPinSeverity } from '@/modules/equipment/domain/equipment-map-types';
import { createClusterDivIcon, createPinDivIcon } from './simulator-map-icons';
import { MAP_SEVERITY_ORDER, MAP_TILE_CONFIG } from './simulator-map-labels';

type Props = {
  readonly pins: readonly MapPinDto[];
  readonly onSelectPin: (pinKey: string) => void;
};

type PinProps = {
  readonly pinKey: string;
  readonly severity: MapPinSeverity;
  readonly count: number;
};

type ClusterProps = {
  severityRank: number;
  total: number;
};

const BRAZIL_CENTER: [number, number] = [-14.235, -51.925];
const SEVERITY_RANK_MAP: Record<MapPinSeverity, number> = { danger: 4, pending: 3, active: 2, transit: 1, neutral: 0 };

function rankToSeverity(rank: number): MapPinSeverity {
  return MAP_SEVERITY_ORDER.find((sev) => SEVERITY_RANK_MAP[sev] === rank) ?? 'neutral';
}

function buildClusterIndex(pins: readonly MapPinDto[]) {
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

export function SimulatorMapCanvas({ pins, onSelectPin }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<leaflet.Map | null>(null);
  const layerRef = useRef<leaflet.LayerGroup | null>(null);
  const clusterRef = useRef<Supercluster<PinProps, ClusterProps> | null>(null);
  const onSelectRef = useRef(onSelectPin);
  onSelectRef.current = onSelectPin;

  useEffect(() => {
    if (!containerRef.current) return undefined;
    const map = leaflet.map(containerRef.current, { center: BRAZIL_CENTER, zoom: 4 });
    leaflet.tileLayer(MAP_TILE_CONFIG.url, { attribution: MAP_TILE_CONFIG.attribution, maxZoom: MAP_TILE_CONFIG.maxZoom }).addTo(map);
    const layerGroup = leaflet.layerGroup().addTo(map);
    mapRef.current = map;
    layerRef.current = layerGroup;

    const renderVisible = () => {
      if (!clusterRef.current || !layerRef.current) return;
      layerRef.current.clearLayers();
      const bounds = map.getBounds();
      const zoom = Math.round(map.getZoom());
      const clusters = clusterRef.current.getClusters([bounds.getWest(), bounds.getSouth(), bounds.getEast(), bounds.getNorth()], zoom);
      for (const feature of clusters) {
        const lng = feature.geometry.coordinates[0];
        const lat = feature.geometry.coordinates[1];
        if (lat === undefined || lng === undefined) continue;
        if (feature.properties && 'cluster' in feature.properties && feature.properties.cluster) {
          const clusterId = feature.properties.cluster_id;
          const clusterProps = feature.properties as unknown as ClusterProps;
          const marker = leaflet.marker([lat, lng], { icon: createClusterDivIcon(clusterProps.total, rankToSeverity(clusterProps.severityRank)) });
          marker.on('click', () => map.setView([lat, lng], clusterRef.current?.getClusterExpansionZoom(clusterId) ?? zoom + 2));
          marker.addTo(layerRef.current);
          continue;
        }
        const pinProps = feature.properties as PinProps;
        const marker = leaflet.marker([lat, lng], { icon: createPinDivIcon(pinProps.count, pinProps.severity) });
        marker.on('click', () => onSelectRef.current(pinProps.pinKey));
        marker.addTo(layerRef.current);
      }
    };

    map.on('moveend zoomend', renderVisible);
    return () => { map.off('moveend zoomend', renderVisible); map.remove(); mapRef.current = null; layerRef.current = null; };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    clusterRef.current = buildClusterIndex(pins);
    if (!map) return;
    const firstPin = pins[0];
    if (pins.length === 1 && firstPin) map.setView([firstPin.latitude, firstPin.longitude], 13);
    else if (pins.length > 1) map.fitBounds(leaflet.latLngBounds(pins.map((pin) => [pin.latitude, pin.longitude])), { padding: [36, 36], maxZoom: 14 });
    else map.setView(BRAZIL_CENTER, 4);
    map.fire('moveend');
  }, [pins]);

  return <div ref={containerRef} className="h-[520px] w-full rounded-lg border border-[var(--color-border-subtle)]" aria-label="Mapa de equipamentos" />;
}
