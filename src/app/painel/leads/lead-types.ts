export interface LeadItem {
  readonly id: string;
  readonly origin: string;
  readonly name: string;
  readonly email: string;
  readonly phone: string;
  readonly ddd: string | null;
  readonly message: string | null;
  readonly status: string;
  readonly assignedOrgId: string | null;
  readonly createdAt: Date;
}

export interface PartnerItem {
  readonly id: string;
  readonly name: string;
}

export interface ProductItem {
  readonly id: string;
  readonly code: string;
  readonly name: string;
}

export interface LeadsTableProps {
  readonly leads: readonly LeadItem[];
  readonly partners?: readonly PartnerItem[];
  readonly products?: readonly ProductItem[];
  readonly isSupport?: boolean;
  readonly isGestor?: boolean;
  readonly readOnly?: boolean;
  readonly currentOrgId?: string;
}

export interface LeadRowProps {
  readonly lead: LeadItem;
  readonly partners: readonly PartnerItem[];
  readonly products?: readonly ProductItem[];
  readonly isSupport: boolean;
  readonly isGestor: boolean;
  readonly readOnly?: boolean;
  readonly currentOrgId?: string;
  readonly assignFormAction: (payload: FormData) => void;
  readonly isAssignPending: boolean;
  readonly delegateFormAction: (payload: FormData) => void;
  readonly isDelegatePending: boolean;
  readonly statusFormAction: (payload: FormData) => void;
  readonly isStatusPending: boolean;
  readonly onOpenConvertModal: (lead: LeadItem) => void;
}
