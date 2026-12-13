'use client';

type Props = {
  readonly latitude: number | null;
  readonly longitude: number | null;
  readonly accuracyMeters: number | null;
  readonly addressSnapshot: string | null;
  readonly installedAt: string | null;
};

export function AssetGpsBadge({
  latitude,
  longitude,
  accuracyMeters,
  addressSnapshot,
}: Props) {
  if (latitude !== null && longitude !== null) {
    const mapsUrl = `https://www.google.com/maps?q=${latitude},${longitude}`;
    return (
      <div className="flex flex-col gap-0.5 text-xs">
        <a
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-medium text-[var(--status-info-text)] hover:text-[var(--status-info-text)] hover:underline"
        >
          📍 {latitude.toFixed(5)}, {longitude.toFixed(5)}
          {accuracyMeters && (
            <span className="text-[10px] text-[var(--color-text-muted)]">
              (±{Math.round(accuracyMeters)}m)
            </span>
          )}
        </a>
        {addressSnapshot && (
          <span className="text-[11px] text-[var(--color-text-secondary)] line-clamp-1">
            {addressSnapshot}
          </span>
        )}
      </div>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
      <span className="h-1.5 w-1.5 rounded-full bg-[var(--status-pending-text)]" />
      Aguardando GPS da instalação
    </span>
  );
}
