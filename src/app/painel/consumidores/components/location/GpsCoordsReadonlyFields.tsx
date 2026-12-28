'use client';

type Props = {
  readonly latitude: number | null;
  readonly longitude: number | null;
  readonly accuracyMeters: number | null;
  readonly sourceLabel?: string;
};

const READONLY_INPUT_CLASS =
  'cursor-not-allowed rounded border border-[var(--border-default)] bg-[var(--surface-inset)] px-2 py-1.5 font-mono text-xs text-[var(--text-secondary)] opacity-75 select-all';

export function GpsCoordsReadonlyFields({ latitude, longitude, accuracyMeters, sourceLabel }: Props) {
  const hasCoords = latitude !== null && longitude !== null;
  const latValue = hasCoords ? latitude.toFixed(6) : 'Aguardando GPS...';
  const lngValue = hasCoords ? longitude.toFixed(6) : 'Aguardando GPS...';
  const accuracyLabel = accuracyMeters !== null ? `±${Math.round(accuracyMeters)}m` : null;

  return (
    <div className="flex flex-col gap-1">
      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-0.5 text-xs font-medium text-[var(--text-muted)]">
          Latitude (somente leitura)
          <input type="text" readOnly disabled value={latValue} aria-label="Latitude capturada" className={READONLY_INPUT_CLASS} />
        </label>
        <label className="flex flex-col gap-0.5 text-xs font-medium text-[var(--text-muted)]">
          Longitude (somente leitura)
          <input type="text" readOnly disabled value={lngValue} aria-label="Longitude capturada" className={READONLY_INPUT_CLASS} />
        </label>
      </div>
      {hasCoords && (
        <p className="text-xs text-[var(--text-muted)]">
          {sourceLabel ?? 'Coordenadas capturadas'}{accuracyLabel ? ` · precisão ${accuracyLabel}` : ''} · inalterável pelo usuário.
        </p>
      )}
    </div>
  );
}
