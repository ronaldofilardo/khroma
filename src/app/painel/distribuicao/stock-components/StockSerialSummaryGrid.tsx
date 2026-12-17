'use client';

import { Badge } from '@/design-system/primitives/badge';
import { formatComodatoChip, STOCK_LICENSE_LABELS } from '@/modules/equipment/domain/stock-billing-labels';
import { STOCK_KIT_ROLE_LABELS } from '@/modules/equipment/domain/stock-kit-role-rules';
import { STOCK_LIFECYCLE_LABELS } from '@/modules/equipment/domain/stock-lifecycle-labels';
import type { StockSerialDetailDto } from '@/modules/equipment/server/stock-tracking-detail-types';
import { toStockBadgeTone } from './stock-tone-badge';

export function StockSerialSummaryGrid({ detail }: { readonly detail: StockSerialDetailDto }) {
  const stageMeta = STOCK_LIFECYCLE_LABELS[detail.lifecycleStage];
  const comodatoChip = formatComodatoChip(detail.comodato);
  const licenseChip = STOCK_LICENSE_LABELS[detail.license.state];
  const kitMeta = STOCK_KIT_ROLE_LABELS[detail.kitInfo.kitRole];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-3 text-xs">
      <div>
        <span className="text-[var(--color-text-muted)]">Etapa: </span>
        <Badge tone={toStockBadgeTone(stageMeta.tone)}>{stageMeta.label}</Badge>
      </div>
      <div>
        <span className="text-[var(--color-text-muted)]">Tipo: </span>
        <Badge tone={toStockBadgeTone(kitMeta.tone)}>{kitMeta.label}</Badge>
      </div>
      <div>
        <span className="text-[var(--color-text-muted)]">Localização: </span>
        <strong className="text-[var(--color-text-primary)]">{detail.locationLabel}</strong>
      </div>
      <div>
        <span className="text-[var(--color-text-muted)]">Lote / NF: </span>
        {detail.batchCode ?? '—'}{detail.supplierInvoiceNumber ? ` · NF ${detail.supplierInvoiceNumber}` : ''}
      </div>
      <div>
        <span className="text-[var(--color-text-muted)]">Comodato: </span>
        <Badge tone={toStockBadgeTone(comodatoChip.tone)}>{comodatoChip.label}</Badge>
      </div>
      <div>
        <span className="text-[var(--color-text-muted)]">Licença: </span>
        <Badge tone={toStockBadgeTone(licenseChip.tone)}>{licenseChip.label}</Badge>
      </div>
      {(detail.replacesSerial || detail.replacedBySerial) && (
        <div className="sm:col-span-2 text-[11px] text-[var(--color-text-secondary)]">
          {detail.replacesSerial && <span>Substituiu: {detail.replacesSerial} </span>}
          {detail.replacedBySerial && <span>Substituído por: {detail.replacedBySerial}</span>}
        </div>
      )}
    </div>
  );
}
