export type EntitlementEvaluationInput = {
  readonly serialNumber: string;
  readonly equipmentFound: boolean;
  readonly equipmentStatus: string | null;
  readonly itemStatus: 'LIGADO' | 'DESLIGADO' | null;
  readonly hasIntegratorBlock: boolean;
  readonly hasConsumerBlock: boolean;
};

export type EntitlementSignalStatus =
  | 'ACTIVE'
  | 'INTEGRATOR_DEFAULT'
  | 'CONSUMER_DEFAULT'
  | 'HARDWARE_NOT_FOUND'
  | 'HARDWARE_INACTIVE'
  | 'MANUALLY_DISABLED';

export type EntitlementSignal = {
  readonly serialNumber: string;
  readonly authorized: boolean;
  readonly status: EntitlementSignalStatus;
  readonly actionForPartner: 'STREAMING_ALLOWED' | 'STREAMING_TERMINATED';
  readonly reason: string;
  readonly evaluatedAt: string;
};
