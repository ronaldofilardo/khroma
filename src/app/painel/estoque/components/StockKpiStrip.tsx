'use client';

import type { StockKpiBucket } from '@/modules/equipment/domain/stock-tracking-stage-types';
import type { StockTrackingKpisDto, StockTrackingScope } from '@/modules/equipment/server/stock-tracking-types';

type KpiCardSpec = {
  readonly bucket: StockKpiBucket;
  readonly label: string;
  readonly value: number;
  readonly accent?: 'pending' | 'danger' | 'active';
};

type Props = {
  readonly kpis: StockTrackingKpisDto;
  readonly activeBucket: StockKpiBucket;
  readonly scope?: StockTrackingScope;
  readonly onSelectBucket: (bucket: StockKpiBucket) => void;
};

function buildCards(kpis: StockTrackingKpisDto, scope: StockTrackingScope): readonly KpiCardSpec[] {
  if (scope === 'INTEGRATOR') {
    return [
      { bucket: 'ALL', label: 'Total de Séries', value: kpis.total },
      { bucket: 'IN_TRANSIT', label: 'Em Trânsito', value: kpis.inTransit, accent: 'pending' },
      { bucket: 'WITH_PARTNER', label: 'Em Mãos', value: kpis.withPartner },
      { bucket: 'ACTIVE_AT_CLIENT', label: 'Ativos no Cliente', value: kpis.activeAtClient, accent: 'active' },
      { bucket: 'INSTALLED_AWAITING_LICENSE', label: 'Instalado (s/ Licença)', value: kpis.installedAwaitingLicense, accent: 'pending' },
      { bucket: 'COMODATO_ATTENTION', label: 'Comodato Pendente', value: kpis.comodatoAttention, accent: 'pending' },
      { bucket: 'RMA', label: 'RMA', value: kpis.rmaCount, accent: 'danger' },
      { bucket: 'WRITTEN_OFF', label: 'Baixados', value: kpis.writtenOffCount },
    ];
  }
  return [
    { bucket: 'ALL', label: 'Total de Séries', value: kpis.total },
    { bucket: 'CENTRAL_STOCK', label: 'Estoque Central', value: kpis.centralStock },
    { bucket: 'IN_TRANSIT', label: 'Em Trânsito', value: kpis.inTransit },
    { bucket: 'WITH_PARTNER', label: 'Com Parceiro', value: kpis.withPartner },
    { bucket: 'ACTIVE_AT_CLIENT', label: 'Ativos no Cliente', value: kpis.activeAtClient, accent: 'active' },
    { bucket: 'INSTALLED_AWAITING_LICENSE', label: 'Instalado (s/ Licença)', value: kpis.installedAwaitingLicense, accent: 'pending' },
    { bucket: 'COMODATO_ATTENTION', label: 'Comodato Pendente', value: kpis.comodatoAttention, accent: 'pending' },
    { bucket: 'LICENSE_OVERDUE', label: 'Licença Atrasada', value: kpis.licenseOverdue, accent: 'danger' },
    { bucket: 'ALERT', label: 'RMA / Alertas', value: kpis.alertCount, accent: 'danger' },
  ];
}

function getValueClass(card: KpiCardSpec): string {
  if (card.value <= 0) return 'text-[var(--color-text-primary)]';
  if (card.accent === 'danger') return 'text-[var(--status-danger-text)]';
  if (card.accent === 'pending') return 'text-[var(--status-pending-text)]';
  if (card.accent === 'active') return 'text-[var(--status-active-text)]';
  return 'text-[var(--color-text-primary)]';
}

export function StockKpiStrip({ kpis, activeBucket, scope = 'GLOBAL', onSelectBucket }: Props) {
  const cards = buildCards(kpis, scope);
  const gridCols = scope === 'INTEGRATOR' ? 'lg:grid-cols-8' : 'lg:grid-cols-9';

  return (
    <div className={`grid grid-cols-2 sm:grid-cols-4 ${gridCols} gap-2`} role="group" aria-label="Indicadores de estoque">
      {cards.map((card) => {
        const isSelected = activeBucket === card.bucket;
        const borderClass = isSelected
          ? 'border-[var(--status-info-border)] bg-[var(--status-info-surface)]'
          : 'border-[var(--color-border-subtle)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-subtle)]';
        return (
          <button
            key={card.bucket}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onSelectBucket(isSelected && card.bucket !== 'ALL' ? 'ALL' : card.bucket)}
            className={`flex flex-col items-start rounded-lg border px-3 py-2 text-left transition-colors ${borderClass}`}
          >
            <span className="text-[10px] font-semibold uppercase tracking-wide text-[var(--color-text-secondary)]">
              {card.label}
            </span>
            <span className={`mt-0.5 text-lg font-bold tabular-nums ${getValueClass(card)}`}>
              {card.value}
            </span>
          </button>
        );
      })}
    </div>
  );
}
