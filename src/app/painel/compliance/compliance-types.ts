import type { FormState } from '@/lib/form-state';

export interface VersionItem {
  readonly id: string;
  readonly version: string;
  readonly content: string;
  readonly status: string;
  readonly publishedAt: Date | null;
  readonly createdAt: Date;
}

export interface DocumentItem {
  readonly id: string;
  readonly type: string;
  readonly title: string;
  readonly versions: readonly VersionItem[];
}

export interface GuardianLinkItem {
  readonly id: string;
  readonly minorFullName: string;
  readonly guardianFullName: string;
  readonly relation: string;
  readonly active: boolean;
  readonly verifiedAt: Date | null;
}

export interface ComplianceManagerProps {
  readonly documents: readonly DocumentItem[];
  readonly guardianLinks: readonly GuardianLinkItem[];
  readonly isSupport: boolean;
}

export interface LegalDocFormProps {
  readonly docState: FormState;
  readonly docAction: (payload: FormData) => void;
  readonly isDocPending: boolean;
}
