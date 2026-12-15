import type { StockKpiBucket } from '@/modules/equipment/domain/stock-tracking-stage-types';
import type { StockTrackingKpisDto, StockTrackingScope } from '@/modules/equipment/server/stock-tracking-types';

export type KpiCardSpec = {
  readonly bucket: StockKpiBucket;
  readonly label: string;
  readonly value: number;
  readonly accent?: 'pending' | 'danger' | 'active';
};

export function buildStockKpiCards(
  kpis: StockTrackingKpisDto,
  scope: StockTrackingScope,
): readonly KpiCardSpec[] {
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
  if (scope === 'DISTRIBUTOR') {
    return [
      { bucket: 'ALL', label: 'Total de Séries', value: kpis.total },
      { bucket: 'IN_TRANSIT_MANAGER', label: 'Trânsito (Suporte)', value: kpis.inTransitManager, accent: 'pending' },
      { bucket: 'WITH_MANAGER', label: 'Estoque Disponível', value: kpis.withManager },
      { bucket: 'WITH_INTEGRATORS', label: 'Com Integradores', value: kpis.withIntegrators },
      { bucket: 'ACTIVE_AT_CLIENT', label: 'Ativos no Cliente', value: kpis.activeAtClient, accent: 'active' },
      { bucket: 'INSTALLED_AWAITING_LICENSE', label: 'Instalado (s/ Licença)', value: kpis.installedAwaitingLicense, accent: 'pending' },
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
