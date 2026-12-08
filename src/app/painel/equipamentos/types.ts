import type { EquipmentRequestDestination, EquipmentRequestStatus } from '@/modules/equipment/domain/request-status';

export type { EquipmentItemDto, CustodyActionState } from '@/app/painel/distribuicao/types';
export { initialCustodyActionState } from '@/app/painel/distribuicao/types';

export type RequestActionState = { readonly ok: boolean; readonly message: string };
export const initialRequestActionState: RequestActionState = { ok: false, message: '' };

export type EquipmentRequestDto = {
  readonly id: string;
  readonly destination: EquipmentRequestDestination;
  readonly quantity: number;
  readonly isCombo?: boolean;
  readonly comboCamerasCount?: number | null;
  readonly comboCameraProductId?: string | null;
  readonly consumerAccountId?: string | null;
  readonly notes?: string | null;
  readonly status: EquipmentRequestStatus;
  readonly responseNotes?: string | null;
  readonly createdAt: Date;
  readonly resolvedAt?: Date | null;
  readonly originRequestId?: string | null;
  readonly product: { readonly id: string; readonly code: string; readonly name: string };
  readonly consumerAccount?: { readonly id: string; readonly name: string } | null;
  readonly comboCameraProduct?: { readonly id: string; readonly code: string; readonly name: string } | null;
  readonly requesterOrg?: { readonly id: string; readonly name: string; readonly isDistributor?: boolean };
  readonly targetOrg?: { readonly id: string; readonly name: string } | null;
  readonly _count?: { readonly fulfillments: number };
};
