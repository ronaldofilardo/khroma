'use client';

import type { InstallationLocationDto } from '@/app/painel/consumidores/location-dto';

export function LocationHierarchySelects({
  activeLocation,
  suggestedLocationNames,
  locationName,
  subdivisionName,
  pointName,
  isNewPoint,
  isIndoor,
  onChangeLocationName,
  onChangeSubdivisionName,
  onChangePointName,
  onChangeIsIndoor,
}: {
  readonly activeLocation: InstallationLocationDto | null;
  readonly suggestedLocationNames: readonly string[];
  readonly locationName: string;
  readonly subdivisionName: string;
  readonly pointName: string;
  readonly isNewPoint: boolean;
  readonly isIndoor: boolean;
  readonly onChangeLocationName: (value: string) => void;
  readonly onChangeSubdivisionName: (value: string) => void;
  readonly onChangePointName: (value: string) => void;
  readonly onChangeIsIndoor: (value: boolean) => void;
}) {
  const subdivisions = activeLocation?.subdivisions ?? [];
  const points = activeLocation?.points ?? [];

  return (
    <div className="flex flex-col gap-2 text-xs">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <label className="flex flex-col gap-1">
          Local
          <input
            type="text"
            list="khroma-location-options"
            value={locationName}
            onChange={(ev) => onChangeLocationName(ev.target.value)}
            placeholder="Ex.: Matriz, Hall, Portaria"
            className="rounded border border-[var(--border-default)] bg-[var(--surface-card)] px-2 py-1.5"
          />
          <datalist id="khroma-location-options">
            {suggestedLocationNames.map((name) => <option key={name} value={name} />)}
          </datalist>
        </label>
        <label className="flex flex-col gap-1">
          Subdivisão
          <input
            type="text"
            list="khroma-subdivision-options"
            value={subdivisionName}
            onChange={(ev) => onChangeSubdivisionName(ev.target.value)}
            placeholder="Opcional (Torre, Andar...)"
            className="rounded border border-[var(--border-default)] bg-[var(--surface-card)] px-2 py-1.5"
          />
          <datalist id="khroma-subdivision-options">
            {subdivisions.map((sub) => <option key={sub.id} value={sub.name} />)}
          </datalist>
        </label>
        <label className="flex flex-col gap-1">
          Ponto
          <input
            type="text"
            list="khroma-point-options"
            value={pointName}
            onChange={(ev) => onChangePointName(ev.target.value)}
            placeholder="Opcional (Corredor, Hall...)"
            className="rounded border border-[var(--border-default)] bg-[var(--surface-card)] px-2 py-1.5"
          />
          <datalist id="khroma-point-options">
            {points.map((pt) => <option key={pt.id} value={pt.name} />)}
          </datalist>
        </label>
      </div>
      {isNewPoint && (
        <label className="flex items-center gap-2 text-[11px] text-[var(--text-secondary)]">
          <input type="checkbox" checked={isIndoor} onChange={(ev) => onChangeIsIndoor(ev.target.checked)} />
          Ambiente interno (subsolo/galpão — exige QR com GPS fraco)
        </label>
      )}
    </div>
  );
}
