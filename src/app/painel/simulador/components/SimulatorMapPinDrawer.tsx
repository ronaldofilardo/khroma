'use client';

import type { MapPinDto } from '@/modules/equipment/domain/equipment-map-types';
import { formatBrazilianCep } from '@/modules/equipment/domain/stock-location-rules';
import { ACTIVATION_STATUS_BADGES, EQUIPMENT_STATUS_BADGES, NOT_APPLICABLE_BADGE } from './simulator-equipment-labels';
import { MAP_LOCATION_KIND_LABELS } from './simulator-map-labels';
import { Heading } from '@/design-system/typography/heading';

type Props = {
  readonly pin: MapPinDto | null;
  readonly onClose: () => void;
  readonly onSimulateSerial: (serialNumber: string) => void;
};

export function SimulatorMapPinDrawer({ pin, onClose, onSimulateSerial }: Props) {
  if (!pin) {
    return (
      <aside className="flex h-[520px] flex-col items-center justify-center rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6 text-center text-xs text-[var(--color-text-secondary)]">
        Selecione um pino no mapa para visualizar as séries, status e simular o sinal.
      </aside>
    );
  }

  return (
    <aside className="flex h-[520px] flex-col gap-3 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-4">
      <div className="flex items-start justify-between gap-2 border-b border-[var(--color-border-subtle)] pb-3">
        <div>
          <span className="rounded bg-[var(--color-surface-subtle)] px-1.5 py-0.5 text-xs font-semibold text-[var(--color-text-secondary)]">
            {MAP_LOCATION_KIND_LABELS[pin.locationKind]}
          </span>
          <Heading as="h2" variant="card" className="mt-1">{pin.label}</Heading>
          <p className="text-xs text-[var(--color-text-secondary)]">
            {pin.precision === 'GPS'
              ? `GPS: ${pin.latitude.toFixed(5)}, ${pin.longitude.toFixed(5)}${pin.accuracyMeters != null ? ` (±${Math.round(pin.accuracyMeters)}m)` : ''}`
              : `CEP aproximado: ${pin.cep ? formatBrazilianCep(pin.cep) : '—'}${pin.city ? ` — ${pin.city}/${pin.state ?? ''}` : ''}`}
          </p>
        </div>
        <button type="button" onClick={onClose} aria-label="Fechar detalhes do local" className="rounded px-2 py-1 text-xs font-semibold text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-subtle)]">
          Fechar
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs text-[var(--color-text-secondary)]">
        <div><strong className="text-[var(--color-text-primary)]">Gestor:</strong> {pin.distributorName ?? '—'}</div>
        <div><strong className="text-[var(--color-text-primary)]">Integrador:</strong> {pin.integratorName ?? '—'}</div>
      </div>

      <div className="flex-1 overflow-y-auto pr-1">
        <ul className="flex flex-col gap-2">
          {pin.entries.map((entry) => {
            const equipBadge = EQUIPMENT_STATUS_BADGES[entry.inventoryStatus];
            const licenseBadge = entry.effectiveActivationStatus ? ACTIVATION_STATUS_BADGES[entry.effectiveActivationStatus] : NOT_APPLICABLE_BADGE;
            return (
              <li key={entry.id} className="flex flex-col gap-2 rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-2.5 text-xs">
                <div>
                  <div className="font-mono font-semibold text-[var(--color-text-primary)]">{entry.serialNumber}</div>
                  <div className="text-xs text-[var(--color-text-secondary)]">{entry.productCode} — {entry.productName}</div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <span className={`rounded border px-1.5 py-0.5 text-xs font-semibold ${equipBadge.className}`}>{equipBadge.label}</span>
                  <span className={`rounded border px-1.5 py-0.5 text-xs font-semibold ${licenseBadge.className}`}>{licenseBadge.label}</span>
                </div>
                <button
                  type="button" onClick={() => onSimulateSerial(entry.serialNumber)}
                  className="w-fit rounded bg-[var(--accent-brand)] px-2.5 py-1 text-xs font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)]"
                >
                  Simular esta série
                </button>
              </li>
            );
          })}
        </ul>
        {pin.remainingCount > 0 && (
          <p className="mt-2 text-center text-xs text-[var(--color-text-secondary)]">
            +{pin.remainingCount} equipamento(s) adicionais neste local. Refine os filtros para visualizar.
          </p>
        )}
      </div>
    </aside>
  );
}
