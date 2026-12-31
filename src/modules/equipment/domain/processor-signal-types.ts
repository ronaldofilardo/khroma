import type { XeqmateAccountSignalSummary } from './xeqmate-account-status-rules';
import type { XeqmateSignalEnvelope } from './xeqmate-envelope-types';

export type ProcessorAccountAssetDto = {
  readonly id: string;
  readonly serialNumber: string | null;
  readonly productCode: string;
  readonly productName: string;
  readonly isHardware: boolean;
  readonly isThirdPartyHardware: boolean;
  readonly activationStatus: string;
  readonly hasGpsAnchor: boolean;
  readonly needsSignalRelease: boolean;
};

export type ProcessorSignalAccountDto = {
  readonly id: string;
  readonly name: string;
  readonly integratorName: string;
  readonly activeLicenseCount: number;
  readonly hasOpenBlock: boolean;
  readonly pendingNewItemsCount: number;
  readonly assets: readonly ProcessorAccountAssetDto[];
  readonly signal: XeqmateAccountSignalSummary;
};

export type ProcessorOutboxFeedEntry = {
  readonly id: string;
  readonly eventType: string;
  readonly status: string;
  readonly createdAt: string;
  readonly envelope: XeqmateSignalEnvelope | null;
};
