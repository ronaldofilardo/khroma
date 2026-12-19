import type { AssetStatus } from './contracts-rules';

export type BulkActivationState =
  | 'AGUARDANDO_PAGAMENTO'
  | 'AGUARDANDO_LOCALIZACAO'
  | 'ATIVO'
  | 'BLOQUEADO'
  | 'DESATIVADO';

export type BulkEnableCandidate = {
  readonly id: string;
  readonly status: AssetStatus;
  readonly activationStatus: BulkActivationState;
  readonly parentItemId: string | null;
  readonly equipmentKitId: string | null;
  readonly replacedByItemId: string | null;
  readonly isSystemManaged: boolean;
  readonly isHardware: boolean;
  readonly productActive: boolean;
  readonly serialNumber: string | null;
  readonly hasCurrentPrice: boolean;
};
