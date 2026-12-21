import Link from 'next/link';
import { AssetGpsBadge } from '@/app/painel/components/asset-gps-badge';
import type { IntegratorConsumerOverviewDto } from '@/modules/hierarchy/server/gestor-integrator-overview-read';

function formatInstallment(current: number | null, total: number | null): string {
  if (current === null || total === null) return '—';
  return `${current}/${total}`;
}

export function IntegratorConsumerOverviewRow({
  integratorId,
  consumer,
}: {
  readonly integratorId: string;
  readonly consumer: IntegratorConsumerOverviewDto;
}) {
  const isOverdue = consumer.overdueBucket !== 'EM_DIA';
  return (
    <tr className="border-b border-[var(--color-border-subtle)]">
      <td className="py-2 pr-3">
        <Link
          href={`/painel/gestores/integrador/${integratorId}/clientes/${consumer.id}`}
          className="font-medium text-[var(--accent-brand-text)] hover:underline"
        >
          {consumer.name}
        </Link>
        <div className="text-[11px] text-[var(--color-text-secondary)]">{consumer.documentMasked}</div>
      </td>
      <td className="py-2 pr-3">{consumer.ddd ?? '—'}</td>
      <td className="py-2 pr-3">
        <div>{consumer.products.join(', ') || '—'}</div>
        {consumer.equipmentSerials.length > 0 && (
          <div className="text-[11px] text-[var(--color-text-secondary)]">
            S/N: {consumer.equipmentSerials.join(', ')}
          </div>
        )}
      </td>
      <td className="py-2 pr-3">
        <span className="text-[var(--status-active-text)]">{consumer.licensesOn} ligada(s)</span>
        {' · '}
        <span className="text-[var(--color-text-secondary)]">{consumer.licensesOff} desligada(s)</span>
      </td>
      <td className="py-2 pr-3">
        <div className="font-semibold">
          {formatInstallment(consumer.installmentNumber, consumer.totalInstallments)}
          {' · '}
          {consumer.latestChargeStatus ?? 'Sem parcela'}
        </div>
        <div className="text-[11px] text-[var(--color-text-secondary)]">
          {isOverdue ? `${consumer.daysOverdue}d atraso · ` : ''}
          {consumer.paymentOrigin}
        </div>
      </td>
      <td className="py-2 pr-3">
        <AssetGpsBadge
          latitude={consumer.latitude}
          longitude={consumer.longitude}
          accuracyMeters={consumer.accuracyMeters}
          addressSnapshot={consumer.addressSnapshot}
          installedAt={consumer.installedAt}
        />
      </td>
    </tr>
  );
}
