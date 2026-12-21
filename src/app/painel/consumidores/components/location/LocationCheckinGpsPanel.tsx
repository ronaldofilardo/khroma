'use client';

import { GpsCoordsReadonlyFields } from './GpsCoordsReadonlyFields';

type DisplayedCoords = {
  readonly latitude: number | null;
  readonly longitude: number | null;
  readonly accuracyMeters: number | null;
  readonly sourceLabel?: string;
};

export function LocationCheckinGpsPanel({
  capturing,
  noSignal,
  error,
  reason,
  displayedCoords,
  maxRegisterAccuracyMeters,
  isRegisterMode,
  onCaptureGps,
  onSimulateDevGps,
  onToggleNoSignal,
  onChangeReason,
}: {
  readonly capturing: boolean;
  readonly noSignal: boolean;
  readonly error: string | null;
  readonly reason: string;
  readonly displayedCoords: DisplayedCoords;
  readonly maxRegisterAccuracyMeters: number;
  readonly isRegisterMode: boolean;
  readonly onCaptureGps: () => void;
  readonly onSimulateDevGps?: () => void;
  readonly onToggleNoSignal: (checked: boolean) => void;
  readonly onChangeReason: (value: string) => void;
}) {
  const showDevSimulate = process.env.NODE_ENV === 'development' && Boolean(onSimulateDevGps) && !noSignal;
  const accuracyTooLow =
    isRegisterMode &&
    !noSignal &&
    displayedCoords.accuracyMeters !== null &&
    displayedCoords.accuracyMeters > maxRegisterAccuracyMeters;

  return (
    <div className="flex flex-col gap-2 rounded border border-[var(--border-default)] bg-[var(--surface-subtle)] p-2.5 text-xs">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={noSignal || capturing}
          onClick={onCaptureGps}
          className="rounded bg-[var(--accent-brand)] px-3 py-1.5 font-semibold text-[var(--accent-brand-contrast)] disabled:opacity-50"
        >
          {capturing ? 'Buscando GPS...' : 'Capturar GPS do dispositivo'}
        </button>
        {showDevSimulate && (
          <button
            type="button"
            onClick={onSimulateDevGps}
            className="rounded border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--status-pending-text)]"
          >
            Simular GPS (DEV)
          </button>
        )}
      </div>
      <GpsCoordsReadonlyFields
        latitude={displayedCoords.latitude}
        longitude={displayedCoords.longitude}
        accuracyMeters={displayedCoords.accuracyMeters}
        sourceLabel={displayedCoords.sourceLabel}
      />
      {accuracyTooLow && (
        <p className="text-[11px] text-[var(--status-pending-text)]">
          Precisão atual (±{Math.round(displayedCoords.accuracyMeters ?? 0)}m) acima do limite de {maxRegisterAccuracyMeters}m. Vá para área aberta ou marque Ambiente interno + QR Code.
        </p>
      )}
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={noSignal} onChange={(ev) => onToggleNoSignal(ev.target.checked)} />
        Sem sinal GPS (exige justificativa e QR/Série)
      </label>
      {error && <p className="text-[var(--status-danger-text)]">{error}</p>}
      <input
        value={reason}
        onChange={(ev) => onChangeReason(ev.target.value)}
        placeholder="Justificativa (obrigatória sem sinal ou fora do raio)"
        className="rounded border border-[var(--border-default)] bg-[var(--surface-card)] px-2 py-1.5"
      />
    </div>
  );
}
