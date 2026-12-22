import type { EquipmentStatus, EquipmentBatchStatus } from '@/modules/equipment/domain/equipment-status';

export type StockActionState = { readonly ok: boolean; readonly message: string };
export const initialStockActionState: StockActionState = { ok: false, message: '' };

export type BatchItemDto = {
  readonly id: string;
  readonly code: string;
  readonly supplierInvoiceNumber?: string | null;
  readonly status: EquipmentBatchStatus;
  readonly expectedQuantity: number;
  readonly receivedAt: Date;
  readonly notes?: string | null;
  readonly supplier: { readonly id: string; readonly name: string };
  readonly product?: { readonly id: string; readonly code: string; readonly name: string } | null;
  readonly totalCount?: number;
  readonly centralCount?: number;
  readonly inventories: readonly {
    readonly id: string;
    readonly status: EquipmentStatus;
    readonly serialNumber: string;
    readonly distributorOrgId?: string | null;
    readonly assignedOrgId?: string | null;
    readonly product?: { readonly id: string; readonly code: string; readonly name: string } | null;
  }[];
};

export type StockInventoryItemDto = {
  readonly id: string;
  readonly serialNumber: string;
  readonly status: EquipmentStatus;
  readonly parentInventoryId?: string | null;
  readonly comodatoMonthsTotal: number;
  readonly comodatoMonthsElapsed: number;
  readonly batch?: {
    readonly id: string;
    readonly code: string;
    readonly supplierInvoiceNumber?: string | null;
  } | null;
  readonly product: {
    readonly id: string;
    readonly code: string;
    readonly name: string;
    readonly description?: string | null;
  };
  readonly distributorOrg?: { readonly id: string; readonly name: string } | null;
  readonly assignedOrg?: { readonly id: string; readonly name: string } | null;
  readonly currentConsumerAccount?: { readonly id: string; readonly name: string } | null;
  readonly demandAllocation?: { readonly status: string; readonly equipmentRequestId: string } | null;
  readonly fulfillments?: readonly {
    readonly dispatchedAt?: Date;
    readonly request?: {
      readonly id: string;
      readonly requestCode: string;
      readonly originRequest?: { readonly id: string; readonly requestCode: string } | null;
    } | null;
  }[];
};

export type OptionDto = {
  readonly id: string;
  readonly name: string;
  readonly code?: string;
  readonly description?: string | null;
  readonly companyId?: string | null;
};
