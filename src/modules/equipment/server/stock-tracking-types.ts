import type { EquipmentStatus } from '../domain/equipment-status';
import type { StockComodatoSummary } from '../domain/stock-comodato-rules';
import type { StockLicenseSummary } from '../domain/stock-license-rules';
import type { EquipmentGpsSnapshot } from '../domain/stock-location-rules';
import type {
  ActivationStateValue,
  StockKitRole,
  StockLifecycleStage,
  StockLocationPrecision,
} from '../domain/stock-tracking-stage-types';

export type StockTrackingScope = 'GLOBAL' | 'DISTRIBUTOR' | 'INTEGRATOR';
export type StockLocationKind = 'CENTRAL' | 'MANAGER' | 'INTEGRATOR' | 'CLIENT';

export type StockTrackingRowDto = {
  readonly id: string;
  readonly serialNumber: string;
  readonly kitRole: StockKitRole;
  readonly parentSerialNumber: string | null;
  readonly bundleComponentCount: number;
  readonly productId: string;
  readonly productCode: string;
  readonly productName: string;
  readonly batchCode: string | null;
  readonly supplierInvoiceNumber: string | null;
  readonly supplierName: string | null;
  readonly inventoryStatus: EquipmentStatus;
  readonly lifecycleStage: StockLifecycleStage;
  readonly effectiveActivationStatus: ActivationStateValue | null;
  readonly comodato: StockComodatoSummary;
  readonly license: StockLicenseSummary;
  readonly locationKind: StockLocationKind;
  readonly locationLabel: string;
  readonly locationAddress: string | null;
  readonly consumerCep: string | null;
  readonly locationPrecision: StockLocationPrecision;
  readonly gps: EquipmentGpsSnapshot | null;
  readonly distributorName: string | null;
  readonly integratorName: string | null;
  readonly consumerName: string | null;
  readonly activeRequestCode: string | null;
  readonly originRequestCode: string | null;
  readonly lastDispatchDocNumber: string | null;
  readonly updatedAtIso: string;
};

export type StockTrackingKpisDto = {
  readonly total: number;
  readonly centralStock: number;
  readonly inTransit: number;
  readonly withPartner: number;
  readonly inTransitManager: number;
  readonly withManager: number;
  readonly withIntegrators: number;
  readonly activeAtClient: number;
  readonly installedAwaitingLicense: number;
  readonly comodatoAttention: number;
  readonly licenseOverdue: number;
  readonly alertCount: number;
  readonly rmaCount: number;
  readonly writtenOffCount: number;
};

export type StockTrackingPageDto = {
  readonly rows: readonly StockTrackingRowDto[];
  readonly totalCount: number;
  readonly page: number;
  readonly pageSize: number;
  readonly totalPages: number;
  readonly kpis: StockTrackingKpisDto;
  readonly fetchedAtIso: string;
};
