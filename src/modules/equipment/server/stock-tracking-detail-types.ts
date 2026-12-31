import type { EquipmentStatus } from '../domain/equipment-status';
import type { StockComodatoSummary } from '../domain/stock-comodato-rules';
import type { StockLicenseSummary } from '../domain/stock-license-rules';
import type { StockKitRole, StockLifecycleStage } from '../domain/stock-tracking-stage-types';

export type StockDetailKitMemberDto = {
  readonly serialNumber: string;
  readonly productLabel: string;
  readonly status: EquipmentStatus;
};

export type StockDetailKitInfoDto = {
  readonly kitRole: StockKitRole;
  readonly parent: StockDetailKitMemberDto | null;
  readonly siblings: readonly StockDetailKitMemberDto[];
  readonly components: readonly StockDetailKitMemberDto[];
};

export type StockDetailMovementDto = {
  readonly id: string;
  readonly fromStatus: string | null;
  readonly toStatus: string;
  readonly fromOrgName: string | null;
  readonly toOrgName: string | null;
  readonly requestCode: string | null;
  readonly dispatchDocNumber: string | null;
  readonly reason: string | null;
  readonly occurredAtIso: string;
};

export type StockDetailInstallmentDto = {
  readonly id: string;
  readonly installmentNumber: number;
  readonly totalInstallments: number;
  readonly dueDateIso: string;
  readonly amount: number;
  readonly status: string;
  readonly paidAtIso: string | null;
  readonly integratorReportedPaidAtIso: string | null;
};

export type StockDetailContractDto = {
  readonly id: string;
  readonly consumerAccountId: string;
  readonly consumerName: string;
  readonly status: string;
  readonly activationStatus: string;
  readonly addressSnapshot: string | null;
  readonly installedAtIso: string | null;
  readonly isCurrent: boolean;
  readonly childServices: readonly {
    readonly id: string;
    readonly description: string;
    readonly status: string;
    readonly activationStatus: string;
  }[];
};

export type StockDetailLicenseChargeDto = {
  readonly id: string;
  readonly period: string;
  readonly dueDateIso: string;
  readonly totalAmount: number | null;
  readonly status: string;
  readonly paidAtIso: string | null;
  readonly boletoSentAtIso: string | null;
  readonly integratorReportedPaidAtIso: string | null;
};

export type StockSerialDetailDto = {
  readonly serialNumber: string;
  readonly productId: string;
  readonly productLabel: string;
  readonly batchCode: string | null;
  readonly supplierInvoiceNumber: string | null;
  readonly supplierName: string | null;
  readonly inventoryStatus: EquipmentStatus;
  readonly lifecycleStage: StockLifecycleStage;
  readonly comodato: StockComodatoSummary;
  readonly license: StockLicenseSummary;
  readonly locationLabel: string;
  readonly locationAddress: string | null;
  readonly replacedBySerial: string | null;
  readonly replacesSerial: string | null;
  readonly kitInfo: StockDetailKitInfoDto;
  readonly movements: readonly StockDetailMovementDto[];
  readonly comodatoInstallments: readonly StockDetailInstallmentDto[];
  readonly contractHistory: readonly StockDetailContractDto[];
  readonly licenseCharges: readonly StockDetailLicenseChargeDto[];
};
