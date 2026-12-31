import { maskConsumerDocument } from '@/modules/contracts/server/consumer-document-mask';
import type { XeqmateAccountSignalSummary } from '@/modules/equipment/domain/xeqmate-account-status-rules';

export type PortfolioConsumerDto = {
  readonly id: string;
  readonly name: string;
  readonly documentMasked: string;
  readonly phone: string | null;
  readonly cep: string | null;
  readonly addressNumber: string | null;
  readonly integratorName: string;
  readonly integratorId: string;
  readonly activeContractsCount: number;
  readonly equipmentSerials: readonly string[];
  readonly latestChargeStatus: string | null;
  readonly xeqmateSignal: XeqmateAccountSignalSummary;
};

type RawPortfolioConsumerRecord = {
  readonly id: string;
  readonly name: string;
  readonly documentEncrypted: string | null;
  readonly phone: string | null;
  readonly cep: string | null;
  readonly addressNumber: string | null;
  readonly organizationId: string;
  readonly items: readonly {
    readonly serialNumber: string | null;
    readonly status: string;
    readonly activationStatus: string;
  }[];
};

const DEFAULT_SIGNAL: XeqmateAccountSignalSummary = {
  status: 'INATIVO',
  lastPulseAt: null,
  lastTrigger: null,
};

export function mapPortfolioConsumer(
  record: RawPortfolioConsumerRecord,
  integratorMap: ReadonlyMap<string, string>,
  signalMap: ReadonlyMap<string, XeqmateAccountSignalSummary>,
  latestChargeMap: ReadonlyMap<string, { readonly status: string }>,
): PortfolioConsumerDto {
  const activeContractsCount = record.items.filter(
    (entry) => entry.status === 'LIGADO' && entry.activationStatus === 'ATIVO',
  ).length;

  return {
    id: record.id,
    name: record.name,
    documentMasked: maskConsumerDocument(record.documentEncrypted),
    phone: record.phone,
    cep: record.cep,
    addressNumber: record.addressNumber,
    integratorName: integratorMap.get(record.organizationId) ?? 'Integrador',
    integratorId: record.organizationId,
    activeContractsCount,
    equipmentSerials: record.items
      .map((contract) => contract.serialNumber)
      .filter((serial): serial is string => Boolean(serial)),
    latestChargeStatus: latestChargeMap.get(record.id)?.status ?? null,
    xeqmateSignal: signalMap.get(record.id) ?? DEFAULT_SIGNAL,
  };
}
