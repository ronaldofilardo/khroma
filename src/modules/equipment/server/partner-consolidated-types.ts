import type { ConsolidatedServiceRowDto } from './consolidated-overview-types';

export type DistributorConsolidatedEquipmentRowDto = {
  readonly productId: string;
  readonly productCode: string;
  readonly productName: string;
  readonly currentStockQuantity: number;
  readonly inTransitQuantity: number;
  readonly integratorDemandQuantity: number;
  readonly requestedToSuporteQuantity: number;
  readonly shortageQuantity: number;
};

export type DistributorConsolidatedTotalsDto = {
  readonly currentStockTotal: number;
  readonly inTransitTotal: number;
  readonly integratorDemandTotal: number;
  readonly requestedToSuporteTotal: number;
  readonly shortageTotal: number;
  readonly activeServicesTotal: number;
};

export type DistributorConsolidatedPayloadDto = {
  readonly equipments: readonly DistributorConsolidatedEquipmentRowDto[];
  readonly services: readonly ConsolidatedServiceRowDto[];
  readonly totals: DistributorConsolidatedTotalsDto;
  readonly fetchedAtIso: string;
};

export type IntegratorConsolidatedEquipmentRowDto = {
  readonly productId: string;
  readonly productCode: string;
  readonly productName: string;
  readonly onHandQuantity: number;
  readonly inTransitQuantity: number;
  readonly requestedQuantity: number;
  readonly installedQuantity: number;
};

export type IntegratorConsolidatedTotalsDto = {
  readonly onHandTotal: number;
  readonly inTransitTotal: number;
  readonly requestedTotal: number;
  readonly installedTotal: number;
  readonly activeServicesTotal: number;
};

export type IntegratorConsolidatedPayloadDto = {
  readonly equipments: readonly IntegratorConsolidatedEquipmentRowDto[];
  readonly services: readonly ConsolidatedServiceRowDto[];
  readonly totals: IntegratorConsolidatedTotalsDto;
  readonly fetchedAtIso: string;
};
