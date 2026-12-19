import type { TenantTransaction } from '@/server/tenant-transaction';
import { evaluateEntitlementSignal } from '../domain/entitlement-rules';
import type { EntitlementSignal, HardwareOrigin } from '../domain/entitlement-types';
import type { XeqmateSignalEnvelope } from '../domain/xeqmate-envelope-types';
import { buildSignedXeqmateEnvelope } from './xeqmate-envelope-builder';
import { verifyRealEntitlement } from './entitlement-verify-service';
import { SCENARIO_PRESETS, type SimulatorScenario } from './simulator-presets';

export type { SimulatorScenario };

export type SimulatorOptions = {
  readonly productCode?: string;
  readonly serviceCode?: string;
  readonly hardwareOrigin?: HardwareOrigin;
  readonly hardwareModel?: string;
};

export type SimulatedSignalResult = {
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

export async function simulateSignal(
  tx: TenantTransaction,
  serialNumber: string,
  scenario: SimulatorScenario = 'NORMAL',
  options: SimulatorOptions = {},
): Promise<SimulatedSignalResult> {
  if (scenario === 'REAL') {
    return verifyRealEntitlement(tx, { serialNumber });
  }

  const origin: HardwareOrigin = scenario === 'CAMERA_TERCEIRO'
    ? 'THIRD_PARTY'
    : (options.hardwareOrigin ?? 'KHROMA');
  const signal = evaluateEntitlementSignal(SCENARIO_PRESETS[scenario](serialNumber, origin));
  const productCode = options.productCode?.trim() || (origin === 'THIRD_PARTY' ? 'TERCEIRO' : 'KME-0202');
  const serviceCode = options.serviceCode?.trim() || 'KMS-0104';
  const elapsed = scenario === 'TROCA_RMA' ? 6 : 0;

  const envelope = buildSignedXeqmateEnvelope({
    trigger: 'SANDBOX_SIMULATION',
    contractItemId: null,
    consumerAccountId: null,
    hardwareOrigin: origin,
    serialNumber,
    productCode,
    serviceCode,
    authorized: signal.authorized,
    status: signal.status,
    reason: signal.reason,
    issuedAt: signal.evaluatedAt,
    validUntil: signal.validUntil,
  });

  return {
    signal,
    envelope,
    metadata: {
      productCode,
      serviceCode,
      hardwareOrigin: origin,
      hardwareModel: options.hardwareModel?.trim() || (origin === 'THIRD_PARTY' ? 'Câmera Terceiro (Externa)' : 'Hardware Khroma em Comodato'),
      comodato: { totalMonths: 24, elapsedMonths: elapsed, remainingMonths: 24 - elapsed },
    },
  };
}
