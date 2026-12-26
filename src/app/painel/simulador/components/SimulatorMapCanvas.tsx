'use client';

import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';
import leaflet from 'leaflet';
import type Supercluster from 'supercluster';
import type { MapPinDto } from '@/modules/equipment/domain/equipment-map-types';
import {
  buildClusterIndex,
  renderClusterLayer,
  type ClusterProps,
  type PinProps,
} from './simulator-map-cluster';
import { MAP_TILE_CONFIG } from './simulator-map-labels';

type Props = {
  readonly pins: readonly MapPinDto[];
  readonly onSelectPin: (pinKey: string) => void;
};

const BRAZIL_CENTER: [number, number] = [-14.235, -51.925];

export function SimulatorMapCanvas({ pins, onSelectPin }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<leaflet.Map | null>(null);
  const layerRef = useRef<leaflet.LayerGroup | null>(null);
  const clusterRef = useRef<Supercluster<PinProps, ClusterProps> | null>(null);
  const onSelectRef = useRef(onSelectPin);
  onSelectRef.current = onSelectPin;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;
    const map = leaflet.map(el, { center: BRAZIL_CENTER, zoom: 4 });
    leaflet
      .tileLayer(MAP_TILE_CONFIG.url, {
        attribution: MAP_TILE_CONFIG.attribution,
        maxZoom: MAP_TILE_CONFIG.maxZoom,
      })
      .addTo(map);
    const layerGroup = leaflet.layerGroup().addTo(map);
    mapRef.current = map;
    layerRef.current = layerGroup;

    const renderVisible = () => {
      if (!clusterRef.current || !layerRef.current) return;
      renderClusterLayer(map, layerRef.current, clusterRef.current, (key) => onSelectRef.current(key));
    };

    map.on('moveend zoomend', renderVisible);
    const rafId = window.requestAnimationFrame(() => map.invalidateSize());
    const resizeObserver = new ResizeObserver(() => map.invalidateSize());
    resizeObserver.observe(el);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      map.off('moveend zoomend', renderVisible);
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    clusterRef.current = buildClusterIndex(pins);
    if (!map) return;
    map.invalidateSize();
    const firstPin = pins[0];
    if (pins.length === 1 && firstPin) map.setView([firstPin.latitude, firstPin.longitude], 13);
    else if (pins.length > 1) {
      map.fitBounds(leaflet.latLngBounds(pins.map((pin) => [pin.latitude, pin.longitude])), {
        padding: [36, 36],
        maxZoom: 14,
      });
    } else map.setView(BRAZIL_CENTER, 4);
    map.fire('moveend');
  }, [pins]);

  return (
    <div
      ref={containerRef}
      className="h-[520px] w-full rounded-lg border border-[var(--color-border-subtle)]"
      aria-label="Mapa de equipamentos"
    />
  );
}
