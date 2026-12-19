import type { TenantTransaction } from '@/server/tenant-transaction';
import { evaluateEntitlementSignal } from '../domain/entitlement-rules';
import type {
  EntitlementEvaluationInput,
  EntitlementSignal,
  HardwareOrigin,
} from '../domain/entitlement-types';
import type { XeqmateSignalEnvelope } from '../domain/xeqmate-envelope-types';
import { findEquipmentBySerial } from './equipment-repository';
import { buildSignedXeqmateEnvelope } from './xeqmate-envelope-builder';
import { loadContractSnapshot, loadFinancialFlags } from './entitlement-verify-queries';
import { resolveDisplayMetadata } from './entitlement-metadata-resolver';

export type VerifyEntitlementResult = {
  readonly signal: EntitlementSignal;
  readonly envelope: XeqmateSignalEnvelope;
  readonly metadata: {
    readonly productCode: string;
    readonly serviceCode: string;
    readonly hardwareOrigin: HardwareOrigin;
    readonly hardwareModel: string;
    readonly comodato: {
      readonly totalMonths: number;
      readonly elapsedMonths: number;
      readonly remainingMonths: number;
    };
  };
};

type ContractSnapshot = Awaited<ReturnType<typeof loadContractSnapshot>>;
type EquipmentSnapshot = Awaited<ReturnType<typeof findEquipmentBySerial>>;

function resolveHardwareOrigin(contractEntry: ContractSnapshot): HardwareOrigin {
  if (!contractEntry) return 'KHROMA';
  const isThirdParty = contractEntry.isThirdPartyHardware || Boolean(contractEntry.parentItem?.isThirdPartyHardware);
  return isThirdParty ? 'THIRD_PARTY' : 'KHROMA';
}

function resolveSerial(querySerial: string | undefined, contractEntry: ContractSnapshot): string {
  return querySerial || contractEntry?.serialNumber || contractEntry?.parentItem?.serialNumber || '';
}

function buildVerifyInput(
  resolvedSerial: string,
  hardwareOrigin: HardwareOrigin,
  contractEntry: ContractSnapshot,
  equipment: EquipmentSnapshot,
  flags: { hasIntegratorBlock: boolean; hasConsumerBlock: boolean; hasComodatoDefault: boolean },
): EntitlementEvaluationInput {
  const itemStatus = contractEntry
    ? contractEntry.status
    : (equipment?.activationStatus === 'ATIVO' ? 'LIGADO' : 'DESLIGADO');
  return {
    serialNumber: resolvedSerial || contractEntry?.id || 'SEM-SERIAL',
    hardwareOrigin,
    equipmentFound: Boolean(equipment),
    equipmentStatus: equipment?.status ?? null,
    itemStatus,
    activationStatus: contractEntry?.activationStatus ?? equipment?.activationStatus ?? null,
    ...flags,
  };
}

export async function verifyRealEntitlement(
  tx: TenantTransaction,
  query: { readonly serialNumber?: string; readonly contractItemId?: string },
): Promise<VerifyEntitlementResult> {
  const contractEntry = await loadContractSnapshot(tx, query);
  const resolvedSerial = resolveSerial(query.serialNumber, contractEntry);
  const hardwareOrigin = resolveHardwareOrigin(contractEntry);
  const equipment = resolvedSerial && tx.equipmentInventory
    ? await findEquipmentBySerial(tx, resolvedSerial)
    : null;
  const flags = contractEntry
    ? await loadFinancialFlags(tx, contractEntry.organizationId, contractEntry.consumerAccountId, contractEntry.id)
    : { hasIntegratorBlock: false, hasConsumerBlock: false, hasComodatoDefault: false };

  const signal = evaluateEntitlementSignal(
    buildVerifyInput(resolvedSerial, hardwareOrigin, contractEntry, equipment, flags),
  );
  const display = resolveDisplayMetadata(contractEntry, equipment);
  const envelope = buildSignedXeqmateEnvelope({
    trigger: 'VERIFY_POLL',
    contractItemId: contractEntry?.id ?? null,
    consumerAccountId: contractEntry?.consumerAccountId ?? equipment?.currentConsumerAccountId ?? null,
    hardwareOrigin,
    serialNumber: resolvedSerial || null,
    productCode: display.productCode === 'N/A' ? null : display.productCode,
    serviceCode: display.serviceCode === 'N/A' ? null : display.serviceCode,
    authorized: signal.authorized,
    status: signal.status,
    reason: signal.reason,
    issuedAt: signal.evaluatedAt,
    validUntil: signal.validUntil,
  });

  return { signal, envelope, metadata: { ...display, hardwareOrigin } };
}
