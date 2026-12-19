'use client';

import { AssetGpsBadge } from '@/app/painel/components/asset-gps-badge';
import { XeqmateSignalBadge } from '@/design-system/feedback/xeqmate-signal-badge';
import type { SupportConsumerRow } from '@/modules/hierarchy/server/support-overview-mapper';

function formatMoney(amount: number | null): string {
  if (amount === null) return '—';
  return amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function SupportConsumerTableRow({ row }: { readonly row: SupportConsumerRow }) {
  return (
    <tr className="border-b border-[var(--color-border-subtle)]">
      <td className="py-2 pr-3 font-medium">{row.consumerName}</td>
      <td className="py-2 pr-3">
        <div>{row.integratorName}</div>
        <div className="text-[11px] text-[var(--color-text-secondary)]">{row.gestorName}</div>
      </td>
      <td className="py-2 pr-3">{row.ddd ?? '—'}</td>
      <td className="py-2 pr-3">
        <div>{row.products.join(', ') || '—'}</div>
        {row.equipmentSerials.length > 0 && (
          <div className="text-[11px] text-[var(--color-text-secondary)]">
            S/N: {row.equipmentSerials.join(', ')}
          </div>
        )}
      </td>
      <td className="py-2 pr-3">
        <span className="text-[var(--status-active-text)]">{row.licensesOn} ligada(s)</span>
        {' · '}
        <span className="text-[var(--color-text-secondary)]">{row.licensesOff} desl.</span>
      </td>
      <td className="py-2 pr-3">
        <XeqmateSignalBadge
          status={row.xeqmateSignal?.status ?? 'INATIVO'}
          lastPulseAt={row.xeqmateSignal?.lastPulseAt}
          showPartnerName
        />
      </td>
      <td className="py-2 pr-3">
        <div className="font-semibold">{formatMoney(row.latestChargeAmount)}</div>
        <div className="text-[11px] text-[var(--color-text-secondary)]">
          {row.latestChargeStatus ?? 'Sem cobrança'}
        </div>
      </td>
      <td className="py-2 pr-3">
        <AssetGpsBadge
          latitude={row.latitude}
          longitude={row.longitude}
          accuracyMeters={row.accuracyMeters}
          addressSnapshot={row.addressSnapshot}
          installedAt={row.installedAt}
        />
      </td>
    </tr>
  );
}
