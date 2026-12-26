import type { DemandConsolidatedRowDto } from './demand-consolidation-types';

export type ConsolidatedEquipmentRowDto = DemandConsolidatedRowDto & {
  readonly currentStockQuantity: number;
  readonly draftPoQuantity: number;
};

export type ConsolidatedServiceRowDto = {
  readonly productId: string;
  readonly productCode: string;
  readonly productName: string;
  readonly activeCount: number;
  readonly awaitingPaymentCount: number;
  readonly awaitingLocationCount: number;
  readonly blockedCount: number;
  readonly deactivatedCount: number;
  readonly totalCount: number;
};

export type ConsolidatedTotalsDto = {
  readonly centralStockTotal: number;
  readonly centralStockFree: number;
  readonly centralStockReserved: number;
  readonly demandPendingTotal: number;
  readonly supplierSentTotal: number;
  readonly supplierDraftTotal: number;
  readonly shortageTotal: number;
  readonly activeServicesTotal: number;
};

export type ConsolidatedOverviewPayloadDto = {
  readonly equipments: readonly ConsolidatedEquipmentRowDto[];
  readonly services: readonly ConsolidatedServiceRowDto[];
  readonly totals: ConsolidatedTotalsDto;
  readonly fetchedAtIso: string;
};
