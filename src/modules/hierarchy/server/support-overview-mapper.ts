import { extractPhoneDdd } from '@/modules/hierarchy/domain/ddd-region-rules';
import type { XeqmateAccountSignalSummary } from '@/modules/equipment/domain/xeqmate-account-status-rules';

export interface SupportConsumerRow {
  readonly id: string;
  readonly consumerName: string;
  readonly gestorName: string;
  readonly integratorName: string;
  readonly ddd: string | null;
  readonly products: readonly string[];
  readonly equipmentSerials: readonly string[];
  readonly licensesOn: number;
  readonly licensesOff: number;
  readonly latestChargeAmount: number | null;
  readonly latestChargeStatus: string | null;
  readonly latitude: number | null;
  readonly longitude: number | null;
  readonly accuracyMeters: number | null;
  readonly addressSnapshot: string | null;
  readonly installedAt: string | null;
  readonly xeqmateSignal?: XeqmateAccountSignalSummary;
}

interface SupportIntegratorInfo {
  readonly id: string;
  readonly name: string;
  readonly phone: string | null;
  readonly manager: { readonly name: string } | null;
}

export interface RawContractSummaryItem {
  readonly status: string;
  readonly description: string;
  readonly serialNumber: string | null;
  readonly latitude: { toString(): string } | null;
  readonly longitude: { toString(): string } | null;
  readonly accuracyMeters: number | null;
  readonly addressSnapshot: string | null;
  readonly installedAt: Date | null;
  readonly product: { readonly name: string } | null;
}

export interface RawSupportAccount {
  readonly id: string;
  readonly name: string;
  readonly organizationId: string;
  readonly items: readonly RawContractSummaryItem[];
  readonly charges: readonly { readonly totalAmount: { toString(): string }; readonly status: string }[];
}

export function extractGpsSummary(contracts: readonly RawContractSummaryItem[]) {
  const gps = contracts.find((row) => row.latitude !== null && row.longitude !== null);
  if (!gps) {
    return { latitude: null, longitude: null, accuracyMeters: null, addressSnapshot: null, installedAt: null };
  }
  return {
    latitude: gps.latitude !== null ? Number(gps.latitude) : null,
    longitude: gps.longitude !== null ? Number(gps.longitude) : null,
    accuracyMeters: gps.accuracyMeters,
    addressSnapshot: gps.addressSnapshot,
    installedAt: gps.installedAt ? gps.installedAt.toISOString() : null,
  };
}

export function summarizeAccountContracts(contracts: readonly RawContractSummaryItem[]) {
  const products = [...new Set(contracts.map((row) => row.product?.name ?? row.description))];
  const equipmentSerials = contracts.map((row) => row.serialNumber).filter(Boolean) as string[];
  const licensesOn = contracts.filter((row) => row.status === 'LIGADO').length;
  const licensesOff = contracts.filter((row) => row.status === 'DESLIGADO').length;
  return { products, equipmentSerials, licensesOn, licensesOff };
}

export function mapSupportConsumerRow(
  account: RawSupportAccount,
  orgMap: ReadonlyMap<string, SupportIntegratorInfo>,
  xeqmateSignal?: XeqmateAccountSignalSummary,
): SupportConsumerRow {
  const org = orgMap.get(account.organizationId);
  const latestCharge = account.charges[0] ?? null;

  return {
    id: account.id,
    consumerName: account.name,
    gestorName: org?.manager?.name ?? 'Custódia SUPORTE',
    integratorName: org?.name ?? 'Integrador',
    ddd: extractPhoneDdd(org?.phone),
    ...summarizeAccountContracts(account.items),
    latestChargeAmount: latestCharge ? Number(String(latestCharge.totalAmount)) : null,
    latestChargeStatus: latestCharge?.status ?? null,
    ...extractGpsSummary(account.items),
    ...(xeqmateSignal ? { xeqmateSignal } : {}),
  };
}
