import type { AssetStatus } from './contracts-rules';

type BulkActivationState = 'AGUARDANDO_PAGAMENTO' | 'ATIVO' | 'BLOQUEADO' | 'DESATIVADO';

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

const hasSerial = (serial: string | null): boolean =>
  serial !== null && serial.trim().length > 0;

const isManageableDisabled = (entry: BulkEnableCandidate): boolean =>
  entry.status === 'DESLIGADO' && !entry.isSystemManaged && entry.replacedByItemId === null;

const canBaseEnable = (entry: BulkEnableCandidate): boolean =>
  entry.productActive && entry.hasCurrentPrice && entry.activationStatus !== 'BLOQUEADO';

const isPassOneEligible = (entry: BulkEnableCandidate): boolean =>
  entry.parentItemId === null &&
  !(entry.equipmentKitId !== null && !entry.isHardware) &&
  canBaseEnable(entry) &&
  (!entry.isHardware || hasSerial(entry.serialNumber));

const isPassTwoEligible = (
  entry: BulkEnableCandidate,
  activeParents: ReadonlySet<string>,
  activeKits: ReadonlySet<string>,
): boolean => {
  if (!canBaseEnable(entry)) return false;
  if (entry.parentItemId !== null) return activeParents.has(entry.parentItemId);
  return entry.equipmentKitId !== null && !entry.isHardware && activeKits.has(entry.equipmentKitId);
};

/** Seleciona candidatos elegíveis em 2 passos (hardware/raiz primeiro, depois serviços). */
export function selectBulkEnableCandidates<T extends BulkEnableCandidate>(
  candidates: readonly T[],
): { readonly eligible: readonly T[]; readonly skippedCount: number } {
  const disabledPool = candidates.filter(isManageableDisabled);
  const passOne = disabledPool.filter(isPassOneEligible);
  const passOneIds = new Set(passOne.map((entry) => entry.id));

  const activeParents = new Set(passOneIds);
  const activeKits = new Set<string>();
  for (const entry of candidates) {
    const activeRoot =
      entry.status === 'LIGADO' && entry.productActive && entry.replacedByItemId === null;
    if (activeRoot) activeParents.add(entry.id);
    const activeKitHw =
      (activeRoot || passOneIds.has(entry.id)) &&
      entry.equipmentKitId !== null &&
      entry.isHardware &&
      hasSerial(entry.serialNumber);
    if (activeKitHw && entry.equipmentKitId !== null) activeKits.add(entry.equipmentKitId);
  }

  const passTwo = disabledPool.filter(
    (entry) => !passOneIds.has(entry.id) && isPassTwoEligible(entry, activeParents, activeKits),
  );
  const eligible = [...passOne, ...passTwo];
  return { eligible, skippedCount: disabledPool.length - eligible.length };
}
