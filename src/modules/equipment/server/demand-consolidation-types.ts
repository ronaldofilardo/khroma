import type { DemandConsolidationRow } from '../domain/demand-consolidation-rules';

export type DemandTraceEntryDto = {
  readonly requestId: string;
  readonly requestCode: string;
  readonly pendingQuantity: number;
  readonly allocatedQuantity: number;
  readonly createdAtIso: string;
  readonly managerName: string;
  readonly integratorName: string | null;
  readonly consumerName: string | null;
  readonly originRequestCode: string | null;
};

export type DemandConsolidatedRowDto = DemandConsolidationRow & {
  readonly traces: readonly DemandTraceEntryDto[];
};

export type PurchaseOrderLineDto = {
  readonly id: string;
  readonly productId: string;
  readonly productCode: string;
  readonly productName: string;
  readonly quantity: number;
  readonly receivedQuantity: number;
  readonly batchCount: number;
  readonly reservedCount: number;
  readonly plannedCount: number;
};

export type PurchaseOrderDto = {
  readonly id: string;
  readonly code: string;
  readonly supplierId: string;
  readonly supplierName: string;
  readonly status: 'RASCUNHO' | 'ENVIADO' | 'RECEBIMENTO_PARCIAL' | 'RECEBIDO' | 'CANCELADO';
  readonly notes: string | null;
  readonly sentAtIso: string | null;
  readonly createdAtIso: string;
  readonly lines: readonly PurchaseOrderLineDto[];
};

export type DemandTabPayloadDto = {
  readonly rows: readonly DemandConsolidatedRowDto[];
  readonly purchaseOrders: readonly PurchaseOrderDto[];
  readonly fetchedAtIso: string;
};
