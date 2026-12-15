'use client';

import { Badge } from '@/design-system/primitives/badge';
import { STOCK_KIT_ROLE_LABELS } from '@/modules/equipment/domain/stock-kit-role-rules';
import type { StockKitRole } from '@/modules/equipment/domain/stock-tracking-stage-types';
import { toStockBadgeTone } from './stock-tone-badge';

type Props = {
  readonly kitRole: StockKitRole;
  readonly parentSerialNumber: string | null;
  readonly bundleComponentCount: number;
  readonly onSelectSerial: (serialNumber: string) => void;
};

export function StockTrackingKitCell({
  kitRole, parentSerialNumber, bundleComponentCount, onSelectSerial,
}: Props) {
  const meta = STOCK_KIT_ROLE_LABELS[kitRole];

  return (
    <td className="py-3 pr-3">
      <Badge tone={toStockBadgeTone(meta.tone)}>{meta.shortLabel}</Badge>
      {kitRole === 'KIT_COMPONENT' && parentSerialNumber && (
        <div className="mt-1">
          <button
            type="button"
            onClick={(ev) => { ev.stopPropagation(); onSelectSerial(parentSerialNumber); }}
            className="font-mono text-[10px] font-semibold text-[var(--status-info-text)] underline hover:opacity-80"
          >
            Kit {parentSerialNumber}
          </button>
        </div>
      )}
      {kitRole === 'KIT_PARENT' && bundleComponentCount > 0 && (
        <div className="mt-1 text-[10px] text-[var(--color-text-muted)]">
          +{bundleComponentCount} comp.
        </div>
      )}
    </td>
  );
}
