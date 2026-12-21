import type { EquipmentRequestDestination, EquipmentRequestStatus } from '@/modules/equipment/domain/request-status';

export type { EquipmentItemDto, CustodyActionState } from '@/app/painel/distribuicao/types';
export { initialCustodyActionState } from '@/app/painel/distribuicao/types';

export type RequestActionState = { readonly ok: boolean; readonly message: string };
export const initialRequestActionState: RequestActionState = { ok: false, message: '' };

export type EquipmentRequestDto = {
  readonly id: string;
  readonly requestCode: string;
  readonly destination: EquipmentRequestDestination;
  readonly quantity: number;
  readonly isKit?: boolean;
  readonly kitCamerasCount?: number | null;
  readonly kitCameraProductId?: string | null;
  readonly consumerAccountId?: string | null;
  readonly contractItemId?: string | null;
  readonly notes?: string | null;
  readonly status: EquipmentRequestStatus;
  readonly responseNotes?: string | null;
  readonly createdAt: Date;
  readonly resolvedAt?: Date | null;
  readonly originRequestId?: string | null;
  readonly originRequest?: {
    readonly id: string;
    readonly requestCode: string;
    readonly isKit?: boolean;
    readonly consumerAccount?: { readonly name: string } | null;
    readonly requesterOrg?: { readonly id: string; readonly name: string } | null;
  } | null;
  readonly escalatedRequests?: readonly {
    readonly id: string;
    readonly requestCode: string;
    readonly status: string;
    readonly quantity?: number;
    readonly _count?: { readonly fulfillments: number };
  }[];
  readonly product: { readonly id: string; readonly code: string; readonly name: string };
  readonly consumerAccount?: { readonly id: string; readonly name: string } | null;
  readonly contractItem?: {
    readonly id: string;
    readonly equipmentKitId?: string | null;
    readonly equipmentKit?: { readonly name: string } | null;
  } | null;
  readonly fulfillments?: readonly {
    readonly inventory: {
      readonly serialNumber: string;
      readonly status: string;
      readonly batch?: { readonly code: string; readonly supplierInvoiceNumber?: string | null } | null;
    };
  }[];
  readonly dispatchInvoiceNumbers?: readonly string[];
  readonly comodatoChargeSummary?: {
    readonly status: string;
    readonly totalAmount: number;
    readonly installmentsCount: number;
  } | null;
  readonly kitCameraProduct?: { readonly id: string; readonly code: string; readonly name: string } | null;
  readonly requesterOrg?: { readonly id: string; readonly name: string; readonly isDistributor?: boolean };
  readonly targetOrg?: { readonly id: string; readonly name: string } | null;
  readonly _count?: { readonly fulfillments: number };
};
