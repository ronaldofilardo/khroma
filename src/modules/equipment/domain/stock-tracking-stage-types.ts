export const STOCK_LIFECYCLE_STAGES = [
  'RMA', 'WRITTEN_OFF', 'CENTRAL_STOCK', 'IN_TRANSIT_MANAGER', 'WITH_MANAGER',
  'IN_TRANSIT_INTEGRATOR', 'WITH_INTEGRATOR', 'ACTIVE_AT_CLIENT',
  'INSTALLED_AWAITING_LICENSE', 'BLOCKED_DELINQUENCY', 'DEACTIVATED', 'DATA_INCONSISTENCY',
] as const;

export type StockLifecycleStage = (typeof STOCK_LIFECYCLE_STAGES)[number];

export const STOCK_COMODATO_STATES = ['NONE', 'RESERVED', 'ACTIVE', 'OVERDUE', 'PAID_OFF'] as const;
export type StockComodatoState = (typeof STOCK_COMODATO_STATES)[number];

export const STOCK_LICENSE_STATES = [
  'NOT_APPLICABLE', 'NO_CHARGE', 'BOLETO_GENERATED', 'AWAITING_PAYMENT',
  'PAYMENT_REPORTED', 'OVERDUE', 'UP_TO_DATE',
] as const;
export type StockLicenseState = (typeof STOCK_LICENSE_STATES)[number];

export type StockSemanticTone = 'neutral' | 'info' | 'active' | 'pending' | 'danger';
export const ACTIVATION_STATUSES = [
  'AGUARDANDO_PAGAMENTO',
  'AGUARDANDO_LOCALIZACAO',
  'ATIVO',
  'BLOQUEADO',
  'DESATIVADO',
] as const;
export type ActivationStateValue = (typeof ACTIVATION_STATUSES)[number];

export const STOCK_LOCATION_PRECISIONS = ['GPS', 'CEP_ONLY', 'NONE'] as const;
export type StockLocationPrecision = (typeof STOCK_LOCATION_PRECISIONS)[number];

export type TrackingContractCandidate = {
  readonly id: string;
  readonly status: 'LIGADO' | 'DESLIGADO';
  readonly activationStatus: ActivationStateValue;
  readonly deletedAt: Date | null;
  readonly replacedByItemId: string | null;
  readonly installedAt: Date | null;
  readonly createdAt: Date;
};

export type TrackingServiceActivation = {
  readonly status: 'LIGADO' | 'DESLIGADO';
  readonly activationStatus: ActivationStateValue;
};

export const STOCK_KIT_ROLES = ['STANDALONE', 'KIT_PARENT', 'KIT_COMPONENT'] as const;
export type StockKitRole = (typeof STOCK_KIT_ROLES)[number];

export type StockKpiBucket =
  | 'ALL' | 'CENTRAL_STOCK' | 'IN_TRANSIT' | 'WITH_PARTNER'
  | 'IN_TRANSIT_MANAGER' | 'WITH_MANAGER' | 'WITH_INTEGRATORS'
  | 'ACTIVE_AT_CLIENT' | 'INSTALLED_AWAITING_LICENSE'
  | 'COMODATO_ATTENTION' | 'LICENSE_OVERDUE' | 'ALERT'
  | 'RMA' | 'WRITTEN_OFF';
