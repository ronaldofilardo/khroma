import { randomUUID } from 'node:crypto';
import type {
  EntitlementSignalStatus,
  EntitlementTrigger,
  HardwareOrigin,
} from '../domain/entitlement-types';
import type {
  XeqmateEnvelopePayload,
  XeqmateSignalEnvelope,
} from '../domain/xeqmate-envelope-types';
import { signEntitlementPayload } from './entitlement-signature';

const ENVELOPE_TTL_MS = 60 * 60 * 1000;

export type BuildEnvelopeInput = {
  readonly eventId?: string;
  readonly trigger: EntitlementTrigger;
  readonly contractItemId: string | null;
  readonly consumerAccountId: string | null;
  readonly hardwareOrigin: HardwareOrigin;
  readonly serialNumber: string | null;
  readonly productCode: string | null;
  readonly serviceCode: string | null;
  readonly authorized: boolean;
  readonly status: EntitlementSignalStatus;
  readonly reason: string;
  readonly issuedAt?: string;
  readonly validUntil?: string;
};

export function buildSignedXeqmateEnvelope(input: BuildEnvelopeInput): XeqmateSignalEnvelope {
  const now = new Date();
  const issuedAt = input.issuedAt ?? now.toISOString();
  const validUntil = input.validUntil ?? new Date(now.getTime() + ENVELOPE_TTL_MS).toISOString();

  const payload: XeqmateEnvelopePayload = {
    eventId: input.eventId ?? randomUUID(),
    partner: 'XEQMATE',
    trigger: input.trigger,
    target: {
      contractItemId: input.contractItemId,
      consumerAccountId: input.consumerAccountId,
      hardwareOrigin: input.hardwareOrigin,
      serialNumber: input.serialNumber,
      productCode: input.productCode,
      serviceCode: input.serviceCode,
    },
    entitlement: {
      authorized: input.authorized,
      status: input.status,
      actionForPartner: input.authorized ? 'STREAMING_ALLOWED' : 'STREAMING_TERMINATED',
      reason: input.reason,
      issuedAt,
      validUntil,
    },
  };

  const { signature, signatureMode } = signEntitlementPayload(payload);
  return { ...payload, signature, signatureMode };
}

type ContractCodeRecord = {
  readonly serialNumber: string | null;
  readonly isThirdPartyHardware: boolean;
  readonly product: { readonly code: string; readonly isHardware: boolean } | null;
  readonly parentItem: {
    readonly serialNumber: string | null;
    readonly isThirdPartyHardware: boolean;
    readonly product: { readonly code: string } | null;
  } | null;
};

export function resolveContractTargetCodes(record: ContractCodeRecord): {
  readonly hardwareOrigin: HardwareOrigin;
  readonly serialNumber: string | null;
  readonly productCode: string | null;
  readonly serviceCode: string | null;
} {
  const parent = record.parentItem;
  const prod = record.product;
  const isThirdParty = record.isThirdPartyHardware || (parent ? parent.isThirdPartyHardware : false);
  const serialNumber = record.serialNumber ?? (parent ? parent.serialNumber : null);
  const ownCode = prod ? prod.code : null;
  const parentCode = parent && parent.product ? parent.product.code : null;

  return {
    hardwareOrigin: isThirdParty ? 'THIRD_PARTY' : 'KHROMA',
    serialNumber,
    productCode: parentCode ?? (prod && prod.isHardware ? ownCode : null),
    serviceCode: parentCode ? ownCode : (prod && prod.isHardware ? null : ownCode),
  };
}
