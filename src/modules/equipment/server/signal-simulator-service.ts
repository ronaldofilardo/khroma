import type { TenantTransaction } from '@/server/tenant-transaction';
import { evaluateEntitlementSignal } from '../domain/entitlement-rules';
import type { EntitlementEvaluationInput, EntitlementSignal } from '../domain/entitlement-types';
import { findEquipmentBySerial } from './equipment-repository';

export type SimulatorScenario =
  | 'REAL'
  | 'NORMAL'
  | 'INADIMPLENCIA_INTEGRADOR'
  | 'INADIMPLENCIA_CONSUMIDOR'
  | 'TROCA_RMA'
  | 'DESLIGADO_MANUAL'
  | 'HARDWARE_INEXISTENTE';

export type SimulatedSignalResult = {
  readonly signal: EntitlementSignal;
  readonly metadata: {
    readonly productCode: string;
    readonly serviceCode: string;
    readonly hardwareModel: string;
    readonly comodato: {
      readonly totalMonths: number;
      readonly elapsedMonths: number;
      readonly remainingMonths: number;
    };
  };
};

type RealEquipmentSnapshot = {
  readonly status: string;
  readonly activationStatus?: string | null;
} | null;

function resolveScenarioInput(
  serialNumber: string,
  scenario: SimulatorScenario,
  realEquipment: RealEquipmentSnapshot,
): EntitlementEvaluationInput {
  if (scenario === 'NORMAL') {
    return { serialNumber, equipmentFound: true, equipmentStatus: 'INSTALADO', itemStatus: 'LIGADO', hasIntegratorBlock: false, hasConsumerBlock: false };
  }
  if (scenario === 'INADIMPLENCIA_INTEGRADOR') {
    return { serialNumber, equipmentFound: true, equipmentStatus: 'INSTALADO', itemStatus: 'LIGADO', hasIntegratorBlock: true, hasConsumerBlock: false };
  }
  if (scenario === 'INADIMPLENCIA_CONSUMIDOR') {
    return { serialNumber, equipmentFound: true, equipmentStatus: 'INSTALADO', itemStatus: 'LIGADO', hasIntegratorBlock: false, hasConsumerBlock: true };
  }
  if (scenario === 'TROCA_RMA') {
    return { serialNumber, equipmentFound: true, equipmentStatus: 'RMA_DEFEITO', itemStatus: 'LIGADO', hasIntegratorBlock: false, hasConsumerBlock: false };
  }
  if (scenario === 'DESLIGADO_MANUAL') {
    return { serialNumber, equipmentFound: true, equipmentStatus: 'INSTALADO', itemStatus: 'DESLIGADO', hasIntegratorBlock: false, hasConsumerBlock: false };
  }
  if (scenario === 'HARDWARE_INEXISTENTE') {
    return { serialNumber, equipmentFound: false, equipmentStatus: null, itemStatus: null, hasIntegratorBlock: false, hasConsumerBlock: false };
  }
  const isInstalledAndActive =
    realEquipment?.status === 'INSTALADO' && realEquipment.activationStatus === 'ATIVO';
  return {
    serialNumber,
    equipmentFound: Boolean(realEquipment),
    equipmentStatus: realEquipment?.status ?? null,
    itemStatus: isInstalledAndActive ? 'LIGADO' : 'DESLIGADO',
    hasIntegratorBlock: false,
    hasConsumerBlock: false,
  };
}

export async function simulateSignal(
  tx: TenantTransaction,
  serialNumber: string,
  scenario: SimulatorScenario = 'NORMAL',
): Promise<SimulatedSignalResult> {
  const equipment = tx.equipmentInventory ? await findEquipmentBySerial(tx, serialNumber) : null;
  const evaluationInput = resolveScenarioInput(serialNumber, scenario, equipment);
  const signal = evaluateEntitlementSignal(evaluationInput);

  const total = equipment?.comodatoMonthsTotal ?? 24;
  const elapsed = equipment?.comodatoMonthsElapsed ?? (scenario === 'TROCA_RMA' ? 6 : 0);

  return {
    signal,
    metadata: {
      productCode: 'TOT01',
      serviceCode: 'MON01',
      hardwareModel: 'Totem com câmera externa sem IA (Comodato 24m)',
      comodato: {
        totalMonths: total,
        elapsedMonths: elapsed,
        remainingMonths: Math.max(0, total - elapsed),
      },
    },
  };
}
