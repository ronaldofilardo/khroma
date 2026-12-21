import type { StockKpiBucket } from '@/modules/equipment/domain/stock-tracking-stage-types';
import type { StockTrackingScope } from '@/modules/equipment/server/stock-tracking-types';

export type BucketFilterSpec = {
  readonly bucket: StockKpiBucket;
  readonly label: string;
};

export function buildStockBucketFilters(scope: StockTrackingScope): readonly BucketFilterSpec[] {
  if (scope === 'INTEGRATOR') {
    return [
      { bucket: 'ALL', label: 'Todas as Séries' },
      { bucket: 'IN_TRANSIT', label: 'Em Trânsito' },
      { bucket: 'WITH_PARTNER', label: 'Em Mãos' },
      { bucket: 'ACTIVE_AT_CLIENT', label: 'Ativos no Cliente' },
      { bucket: 'INSTALLED_AWAITING_LICENSE', label: 'Instalado (s/ Licença)' },
      { bucket: 'COMODATO_ATTENTION', label: 'Comodato Pendente' },
      { bucket: 'RMA', label: 'RMA' },
      { bucket: 'WRITTEN_OFF', label: 'Baixados' },
    ];
  }
  if (scope === 'DISTRIBUTOR') {
    return [
      { bucket: 'ALL', label: 'Todas as Séries' },
      { bucket: 'IN_TRANSIT_MANAGER', label: 'Trânsito (Suporte)' },
      { bucket: 'WITH_MANAGER', label: 'Estoque Disponível' },
      { bucket: 'WITH_INTEGRATORS', label: 'Com Integradores' },
      { bucket: 'ACTIVE_AT_CLIENT', label: 'Ativos no Cliente' },
      { bucket: 'INSTALLED_AWAITING_LICENSE', label: 'Instalado (s/ Licença)' },
      { bucket: 'RMA', label: 'RMA' },
      { bucket: 'WRITTEN_OFF', label: 'Baixados' },
    ];
  }
  return [
    { bucket: 'ALL', label: 'Todas as Séries' },
    { bucket: 'CENTRAL_STOCK', label: 'Estoque Central' },
    { bucket: 'IN_TRANSIT', label: 'Em Trânsito' },
    { bucket: 'WITH_PARTNER', label: 'Com Parceiro' },
    { bucket: 'ACTIVE_AT_CLIENT', label: 'Ativos no Cliente' },
    { bucket: 'INSTALLED_AWAITING_LICENSE', label: 'Instalado (s/ Licença)' },
    { bucket: 'COMODATO_ATTENTION', label: 'Comodato Pendente' },
    { bucket: 'LICENSE_OVERDUE', label: 'Licença Atrasada' },
    { bucket: 'ALERT', label: 'RMA / Alertas' },
  ];
}
