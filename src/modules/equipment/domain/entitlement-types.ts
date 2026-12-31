export type HardwareOrigin = 'KHROMA' | 'THIRD_PARTY';

export type EntitlementTrigger =
  | 'LICENSE_ACTIVATED'
  | 'CLOSING_SETTLED'
  | 'CLOSING_PARTIAL_SETTLED'
  | 'COMODATO_PAID'
  | 'ACCESS_BLOCKED'
  | 'ACCESS_RELEASED'
  | 'SERVICE_REVOKED'
  | 'MANUALLY_DISABLED'
  | 'VERIFY_POLL'
  | 'SANDBOX_SIMULATION'
  | 'SUPPORT_SIMULATED_RELEASE'
  | 'SUPPORT_SIMULATED_CUT'
  | 'PROCESSOR_SIMULATED_RELEASE'
  | 'PROCESSOR_SIMULATED_CUT';

export type EntitlementSignalStatus =
  | 'ACTIVE'
  | 'INTEGRATOR_DEFAULT'
  | 'CONSUMER_DEFAULT'
  | 'PAYMENT_PENDING'
  | 'LOCATION_PENDING'
  | 'SERVICE_REVOKED'
  | 'HARDWARE_NOT_FOUND'
  | 'HARDWARE_INACTIVE'
  | 'MANUALLY_DISABLED';

export type EntitlementAction = 'STREAMING_ALLOWED' | 'STREAMING_TERMINATED';

export type EntitlementEvaluationInput = {
  readonly serialNumber: string;
  readonly hardwareOrigin?: HardwareOrigin;
  readonly equipmentFound: boolean;
  readonly equipmentStatus: string | null;
  readonly itemStatus: 'LIGADO' | 'DESLIGADO' | null;
  readonly activationStatus?: string | null;
  readonly hasIntegratorBlock: boolean;
  readonly hasConsumerBlock: boolean;
  readonly hasComodatoDefault?: boolean;
  readonly hasProcessorManualCut?: boolean;
};

export type EntitlementSignal = {
  readonly serialNumber: string;
  readonly authorized: boolean;
  readonly status: EntitlementSignalStatus;
  readonly actionForPartner: EntitlementAction;
  readonly reason: string;
  readonly evaluatedAt: string;
  readonly validUntil: string;
};
