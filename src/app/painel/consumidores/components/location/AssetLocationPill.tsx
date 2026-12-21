'use client';

import type { AssetLocationSummaryDto } from '@/app/painel/consumidores/location-dto';
import { useAccountLocation } from './AccountLocationContext';

const INFO_CLASS =
  'inline-flex items-center gap-1 rounded border border-[var(--status-info-border)] bg-[var(--status-info-surface)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--status-info-text)]';
const PENDING_CLASS =
  'inline-flex items-center gap-1 rounded border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--status-pending-text)]';

const formatPillCoords = (location: AssetLocationSummaryDto | null | undefined): string =>
  location?.latitude != null && location?.longitude != null
    ? `${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)}`
    : '';

function buildPillMeta(location?: AssetLocationSummaryDto | null) {
  const isLocated = Boolean(location && (location.locationName || location.latitude !== null));
  if (!isLocated) {
    return {
      isLocated: false,
      label: 'Aguardando localização',
      coords: '',
      accuracy: '',
      className: PENDING_CLASS,
      title: 'Clique para registrar a localização deste equipamento',
    };
  }
  const segments = [location?.locationName, location?.subdivisionName, location?.pointName].filter(
    (part): part is string => Boolean(part),
  );
  const coords = formatPillCoords(location);
  const baseTitle = location?.lastValidatedAt
    ? `Validado em ${new Date(location.lastValidatedAt).toLocaleString('pt-BR')}`
    : 'Localização registrada';
  return {
    isLocated: true,
    label: segments.length > 0 ? segments.join(' › ') : 'Local ancorado',
    coords,
    accuracy: location?.accuracyMeters != null ? ` (±${Math.round(location.accuracyMeters)}m)` : '',
    className: INFO_CLASS,
    title: coords ? `${baseTitle} · GPS: ${coords}` : baseTitle,
  };
}

export function AssetLocationPill({
  location,
  assetId,
}: {
  readonly location?: AssetLocationSummaryDto | null;
  readonly assetId?: string;
}) {
  const locationCtx = useAccountLocation();
  const meta = buildPillMeta(location);
  const content = (
    <>
      <span>{meta.label}</span>
      {meta.coords && <span className="font-mono text-[var(--text-muted)] opacity-75 select-all">{meta.coords}</span>}
      {meta.accuracy && <span className="font-mono text-[var(--text-muted)]">{meta.accuracy}</span>}
    </>
  );

  if (locationCtx?.canCheckin && assetId) {
    return (
      <button
        type="button"
        title={meta.title}
        aria-label={meta.isLocated ? `Validar localização: ${meta.label}` : 'Registrar localização do equipamento'}
        onClick={() => locationCtx.openCheckin({ assetIds: [assetId], kind: meta.isLocated ? 'VALIDATE' : 'REGISTER' })}
        className={`${meta.className} cursor-pointer transition-opacity hover:opacity-80`}
      >
        {content}
      </button>
    );
  }

  return <span title={meta.title} className={meta.className}>{content}</span>;
}
