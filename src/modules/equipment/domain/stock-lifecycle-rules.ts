import type { EquipmentStatus } from './equipment-status';
import type {
  ActivationStateValue,
  StockLifecycleStage,
  TrackingContractCandidate,
  TrackingServiceActivation,
} from './stock-tracking-stage-types';

export type { ActivationStateValue, TrackingContractCandidate };

const NON_INSTALLED_STAGE_MAP: Record<Exclude<EquipmentStatus, 'INSTALADO'>, StockLifecycleStage> = {
  RMA_DEFEITO: 'RMA',
  BAIXADO: 'WRITTEN_OFF',
  EM_ESTOQUE: 'CENTRAL_STOCK',
  EM_TRANSITO_GESTOR: 'IN_TRANSIT_MANAGER',
  ESTOQUE_GESTOR: 'WITH_MANAGER',
  EM_TRANSITO_INTEGRADOR: 'IN_TRANSIT_INTEGRATOR',
  CONSIGNADO_INTEGRADOR: 'WITH_INTEGRATOR',
};

const ACTIVATION_STAGE_MAP: Record<ActivationStateValue, StockLifecycleStage> = {
  ATIVO: 'ACTIVE_AT_CLIENT',
  AGUARDANDO_PAGAMENTO: 'INSTALLED_AWAITING_LICENSE',
  AGUARDANDO_LOCALIZACAO: 'INSTALLED_AWAITING_LICENSE',
  BLOQUEADO: 'BLOCKED_DELINQUENCY',
  DESATIVADO: 'DEACTIVATED',
};

export function selectCurrentContractRecord<T extends TrackingContractCandidate>(
  candidates: readonly T[],
): T | null {
  const active = candidates.filter((rec) => rec.deletedAt === null && rec.replacedByItemId === null);
  if (active.length === 0) return null;
  return [...active].sort((left, right) => {
    const rankDiff = (right.status === 'LIGADO' ? 1 : 0) - (left.status === 'LIGADO' ? 1 : 0);
    if (rankDiff !== 0) return rankDiff;
    return (right.installedAt ?? right.createdAt).getTime() - (left.installedAt ?? left.createdAt).getTime();
  })[0] ?? null;
}

function deriveInstalledStage(
  inventoryActivation: ActivationStateValue | null,
  currentContract: TrackingContractCandidate | null,
  childServices: readonly TrackingServiceActivation[],
): StockLifecycleStage {
  if (!currentContract) return 'DATA_INCONSISTENCY';
  if (childServices.length > 0) {
    if (childServices.some((svc) => svc.activationStatus === 'BLOQUEADO')) return 'BLOCKED_DELINQUENCY';
    if (childServices.some((svc) => svc.activationStatus === 'ATIVO')) return 'ACTIVE_AT_CLIENT';
    if (childServices.some((svc) => svc.activationStatus === 'AGUARDANDO_PAGAMENTO' || svc.activationStatus === 'AGUARDANDO_LOCALIZACAO')) return 'INSTALLED_AWAITING_LICENSE';
    return 'DEACTIVATED';
  }
  const effective = inventoryActivation ?? currentContract.activationStatus;
  if (effective === 'DESATIVADO' || (currentContract.status === 'DESLIGADO' && effective === 'ATIVO')) return 'DEACTIVATED';
  return ACTIVATION_STAGE_MAP[effective];
}

export function deriveStockLifecycleStage(input: {
  readonly inventoryStatus: EquipmentStatus;
  readonly inventoryActivation: ActivationStateValue | null;
  readonly currentContract: TrackingContractCandidate | null;
  readonly childServices: readonly TrackingServiceActivation[];
}): StockLifecycleStage {
  if (input.inventoryStatus !== 'INSTALADO') return NON_INSTALLED_STAGE_MAP[input.inventoryStatus];
  return deriveInstalledStage(input.inventoryActivation, input.currentContract, input.childServices);
}
