import type {
  EntitlementAction,
  EntitlementSignalStatus,
  EntitlementTrigger,
  HardwareOrigin,
} from './entitlement-types';

export type XeqmateEnvelopePayload = {
  readonly eventId: string;
  readonly partner: 'XEQMATE';
  readonly trigger: EntitlementTrigger;
  readonly target: {
    readonly contractItemId: string | null;
    readonly consumerAccountId: string | null;
    readonly hardwareOrigin: HardwareOrigin;
    readonly serialNumber: string | null;
    readonly productCode: string | null;
    readonly serviceCode: string | null;
  };
  readonly entitlement: {
    readonly authorized: boolean;
    readonly status: EntitlementSignalStatus;
    readonly actionForPartner: EntitlementAction;
    readonly reason: string;
    readonly issuedAt: string;
    readonly validUntil: string;
  };
};

export type XeqmateSignalEnvelope = XeqmateEnvelopePayload & {
  readonly signature: string;
  readonly signatureMode: 'HMAC_SHA256' | 'SIMULATED_DEV';
};
