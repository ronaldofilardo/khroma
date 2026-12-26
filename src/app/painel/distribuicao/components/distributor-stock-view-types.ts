import type { StockKpiBucket } from '@/modules/equipment/domain/stock-tracking-stage-types';
import type { DistributorConsolidatedPayloadDto } from '@/modules/equipment/server/partner-consolidated-types';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { EquipmentItemDto, IntegratorOptionDto } from '../types';
import type { DistributorWorkspaceTab } from './DistributorWorkspaceTabs';

export type DistributorOptionProduct = {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly description?: string | null;
};

export type DistributorUnifiedStockViewProps = {
  readonly initialPage: import('@/modules/equipment/server/stock-tracking-types').StockTrackingPageDto;
  readonly initialConsolidated?: DistributorConsolidatedPayloadDto | null;
  readonly initialOperationalStock?: readonly EquipmentItemDto[] | null;
  readonly initialReceivedRequests?: readonly EquipmentRequestDto[] | null;
  readonly integrators: readonly IntegratorOptionDto[];
  readonly hardwareProducts: readonly DistributorOptionProduct[];
  readonly canEscalate: boolean;
  readonly canFulfill: boolean;
  readonly canReturn: boolean;
  readonly initialBucket?: StockKpiBucket;
  readonly initialRequestCode?: string | null;
  readonly initialOrdersOpen?: boolean;
  readonly initialTab?: DistributorWorkspaceTab;
};
