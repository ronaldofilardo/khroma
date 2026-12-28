'use client';

import { Badge } from '@/design-system/primitives/badge';
import { formatComodatoChip, STOCK_LICENSE_LABELS } from '@/modules/equipment/domain/stock-billing-labels';
import { STOCK_LIFECYCLE_LABELS } from '@/modules/equipment/domain/stock-lifecycle-labels';
import type { StockTrackingRowDto } from '@/modules/equipment/server/stock-tracking-types';
import { StockTrackingKitCell } from './StockTrackingKitCell';
import { toStockBadgeTone } from './stock-tone-badge';

const LOCATION_PREFIX = {
  CENTRAL: 'Central', MANAGER: 'Gestor', INTEGRATOR: 'Integrador', CLIENT: 'Cliente',
} as const;

type RowProps = {
  readonly record: StockTrackingRowDto;
  readonly onSelectSerial: (serialNumber: string) => void;
  readonly onSelectRequestCode?: (requestCode: string) => void;
};

export function StockTrackingRow({ record, onSelectSerial, onSelectRequestCode }: RowProps) {
  const stageMeta = STOCK_LIFECYCLE_LABELS[record.lifecycleStage];
  const comodatoChip = formatComodatoChip(record.comodato);
  const licenseChip = STOCK_LICENSE_LABELS[record.license.state];

  return (
    <tr
      onClick={() => onSelectSerial(record.serialNumber)}
      className="cursor-pointer hover:bg-[var(--color-surface-subtle)] transition-colors"
    >
      <td className="py-2.5 pr-2">
        <div className="font-mono text-xs font-bold text-[var(--color-text-primary)]">{record.serialNumber}</div>
        <div className="text-xs text-[var(--color-text-secondary)]">{record.productCode} — {record.productName}</div>
        <div className="text-xs text-[var(--color-text-muted)]">
          Lote {record.batchCode ?? '—'}{record.supplierInvoiceNumber ? ` · NF ${record.supplierInvoiceNumber}` : ''}
        </div>
      </td>
      <StockTrackingKitCell
        kitRole={record.kitRole}
        parentSerialNumber={record.parentSerialNumber}
        bundleComponentCount={record.bundleComponentCount}
        onSelectSerial={onSelectSerial}
      />
      <td className="py-2.5 pr-2">
        <Badge tone={toStockBadgeTone(stageMeta.tone)}>{stageMeta.label}</Badge>
        <div className="mt-1.5 flex items-center gap-1" aria-label={`Etapa ${stageMeta.stepIndex} de 6`}>
          {[1, 2, 3, 4, 5, 6].map((step) => (
            <span
              key={step}
              className={`h-1.5 w-2.5 rounded-full ${
                step <= stageMeta.stepIndex ? 'bg-[var(--accent-brand)]' : 'bg-[var(--color-border-subtle)]'
              }`}
            />
          ))}
        </div>
      </td>
      <td className="py-2.5 pr-2">
        <div className="text-xs font-medium text-[var(--color-text-primary)]">
          {LOCATION_PREFIX[record.locationKind]}: {record.locationLabel}
        </div>
        {record.locationAddress && (
          <div className="max-w-[165px] truncate text-xs text-[var(--color-text-muted)]" title={record.locationAddress}>
            {record.locationAddress}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--color-text-secondary)]">
          {record.activeRequestCode && (
            onSelectRequestCode ? (
              <button
                type="button"
                onClick={(ev) => { ev.stopPropagation(); onSelectRequestCode(record.activeRequestCode!); }}
                className="font-mono font-semibold text-[var(--status-info-text)] underline hover:opacity-80"
              >
                Ped. {record.activeRequestCode}
              </button>
            ) : (
              <span>Ped. {record.activeRequestCode}</span>
            )
          )}
          {record.lastDispatchDocNumber && <span>Remessa {record.lastDispatchDocNumber}</span>}
        </div>
      </td>
      <td className="py-2.5 pr-2">
        <Badge tone={toStockBadgeTone(comodatoChip.tone)}>{comodatoChip.label}</Badge>
      </td>
      <td className="py-2.5 pr-2">
        <Badge tone={toStockBadgeTone(licenseChip.tone)}>{licenseChip.label}</Badge>
        {record.license.latestPeriod && (
          <div className="mt-0.5 text-xs text-[var(--color-text-muted)]">Ref. {record.license.latestPeriod}</div>
        )}
      </td>
      <td className="py-2.5 text-right whitespace-nowrap">
        <button
          type="button"
          onClick={(ev) => { ev.stopPropagation(); onSelectSerial(record.serialNumber); }}
          className="whitespace-nowrap rounded border border-[var(--color-border-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--color-text-primary)] hover:bg-[var(--color-surface)]"
        >
          Rastrear
        </button>
      </td>
    </tr>
  );
}
