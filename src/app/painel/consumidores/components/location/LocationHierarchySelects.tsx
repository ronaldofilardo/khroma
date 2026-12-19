'use client';

import type { InstallationLocationDto } from '@/app/painel/consumidores/location-dto';

export function LocationHierarchySelects({
  locations,
  locationId,
  subdivisionId,
  pointId,
  canCreateLocation,
  showCreateButtons,
  onSelectLocation,
  onSelectSubdivision,
  onSelectPoint,
  onStartCreate,
}: {
  readonly locations: readonly InstallationLocationDto[];
  readonly locationId: string;
  readonly subdivisionId: string;
  readonly pointId: string;
  readonly canCreateLocation: boolean;
  readonly showCreateButtons: boolean;
  readonly onSelectLocation: (id: string) => void;
  readonly onSelectSubdivision: (id: string) => void;
  readonly onSelectPoint: (id: string) => void;
  readonly onStartCreate: (mode: 'location' | 'subdivision' | 'point') => void;
}) {
  const activeLocation = locations.find((loc) => loc.id === locationId) ?? null;
  const points = activeLocation?.points.filter((pt) => !subdivisionId || pt.subdivisionId === subdivisionId) ?? [];

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-3">
        <label className="flex flex-col gap-1">
          Local
          <select value={locationId} onChange={(ev) => onSelectLocation(ev.target.value)} className="rounded border border-[var(--border-default)] bg-[var(--surface-card)] px-2 py-1.5">
            <option value="">Selecione...</option>
            {locations.map((loc) => <option key={loc.id} value={loc.id}>{loc.name}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          Subdivisão
          <select value={subdivisionId} onChange={(ev) => onSelectSubdivision(ev.target.value)} className="rounded border border-[var(--border-default)] bg-[var(--surface-card)] px-2 py-1.5">
            <option value="">Nenhuma</option>
            {activeLocation?.subdivisions.map((sub) => <option key={sub.id} value={sub.id}>{sub.name}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          Ponto
          <select value={pointId} onChange={(ev) => onSelectPoint(ev.target.value)} className="rounded border border-[var(--border-default)] bg-[var(--surface-card)] px-2 py-1.5">
            <option value="">Nenhum</option>
            {points.map((pt) => <option key={pt.id} value={pt.id}>{pt.name}{pt.isIndoor ? ' (interno)' : ''}</option>)}
          </select>
        </label>
      </div>
      {canCreateLocation && showCreateButtons && (
        <div className="flex flex-wrap gap-3 text-[11px]">
          <button type="button" onClick={() => onStartCreate('location')} className="underline">+ Novo local</button>
          {locationId && <button type="button" onClick={() => onStartCreate('subdivision')} className="underline">+ Nova subdivisão</button>}
          {locationId && <button type="button" onClick={() => onStartCreate('point')} className="underline">+ Novo ponto</button>}
        </div>
      )}
    </div>
  );
}
