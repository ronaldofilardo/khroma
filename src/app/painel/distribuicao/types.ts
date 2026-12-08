import type { EquipmentStatus } from '@/modules/equipment/domain/equipment-status';
import type { DetectedReceiptLink } from '@/modules/contracts/domain/receipt-link';

export type CustodyActionState = {
  readonly ok: boolean;
  readonly message: string;
  readonly links?: readonly DetectedReceiptLink[];
};

export const initialCustodyActionState: CustodyActionState = {
  ok: false,
  message: '',
};

export type EquipmentItemDto = {
  readonly id: string;
  readonly serialNumber: string;
  readonly status: EquipmentStatus;
  readonly comodatoMonthsTotal: number;
  readonly comodatoMonthsElapsed: number;
  readonly product: {
    readonly id?: string;
    readonly code: string;
    readonly name: string;
    readonly description?: string | null;
  };
  readonly batch?: { readonly id: string; readonly code: string } | null;
  readonly assignedOrg?: { readonly id: string; readonly name: string } | null;
  readonly distributorOrg?: { readonly id: string; readonly name: string } | null;
  readonly currentConsumerAccount?: { readonly id: string; readonly name: string } | null;
  readonly parentInventoryId?: string | null;
  readonly bundleComponents?: readonly { readonly id: string; readonly serialNumber: string }[];
};

export type IntegratorOptionDto = {
  readonly id: string;
  readonly name: string;
};
