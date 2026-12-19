import { formatBrazilianCep, type EquipmentGpsSnapshot } from '@/modules/equipment/domain/stock-location-rules';
import type { StockLocationPrecision } from '@/modules/equipment/domain/stock-tracking-stage-types';

type Props = {
  readonly gps: EquipmentGpsSnapshot | null;
  readonly consumerCep: string | null;
  readonly locationPrecision: StockLocationPrecision;
};

export function EquipmentLocationCell({ gps, consumerCep, locationPrecision }: Props) {
  if (locationPrecision === 'GPS' && gps !== null) {
    return (
      <div className="flex flex-col gap-0.5 text-xs">
        <span className="inline-flex w-fit items-center gap-1 rounded border border-[var(--color-border-subtle)] bg-[var(--status-info-surface)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--status-info-text)]">
          GPS
        </span>
        <span className="font-mono text-[11px] text-[var(--color-text-primary)]">
          {gps.latitude.toFixed(5)}, {gps.longitude.toFixed(5)}
          {gps.accuracyMeters != null && (
            <span className="ml-1 text-[10px] text-[var(--color-text-muted)]">
              (±{Math.round(gps.accuracyMeters)}m)
            </span>
          )}
        </span>
      </div>
    );
  }

  if (locationPrecision === 'CEP_ONLY' && consumerCep !== null) {
    return (
      <div className="flex flex-col gap-0.5 text-xs">
        <span className="font-mono text-[11px] text-[var(--color-text-primary)]">
          {formatBrazilianCep(consumerCep)}
        </span>
        <span className="w-fit rounded bg-[var(--status-pending-surface)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--status-pending-text)]">
          Aproximado
        </span>
      </div>
    );
  }

  return (
    <span className="text-xs text-[var(--color-text-muted)]">
      Sem localização
    </span>
  );
}
