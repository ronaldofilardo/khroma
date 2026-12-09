import { formatThirdPartyProductLabel } from '@/modules/contracts/domain/third-party-hardware';
import type { IntegratorAssetDto } from './integrator-assets-dto';

type RawManagerContractRecord = {
  readonly id: string;
  readonly description: string;
  readonly serialNumber: string | null;
  readonly status: 'LIGADO' | 'DESLIGADO';
  readonly enabledAt: Date | null;
  readonly disabledAt: Date | null;
  readonly isThirdPartyHardware: boolean;
  readonly thirdPartyName: string | null;
  readonly thirdPartyManufacturer: string | null;
  readonly latitude: { toString(): string } | null;
  readonly longitude: { toString(): string } | null;
  readonly accuracyMeters: number | null;
  readonly installedAt: Date | null;
  readonly addressSnapshot: string | null;
  readonly product: { readonly code: string; readonly name: string; readonly isHardware: boolean } | null;
  readonly consumerAccount: { readonly id: string; readonly name: string; readonly kind: string };
  readonly childServices: readonly {
    readonly id: string;
    readonly description: string;
    readonly status: 'LIGADO' | 'DESLIGADO';
    readonly enabledAt: Date | null;
    readonly disabledAt: Date | null;
    readonly product: { readonly code: string; readonly name: string } | null;
  }[];
};

/** Converte registros de contrato do integrador para DTO do gestor. */
export function mapContractRecordsToIntegratorAssets(
  contractRecords: readonly RawManagerContractRecord[],
): IntegratorAssetDto[] {
  return contractRecords.map((contractRecord) => ({
    id: contractRecord.id,
    description: contractRecord.description,
    serialNumber: contractRecord.serialNumber,
    status: contractRecord.status,
    enabledAt: contractRecord.enabledAt ? contractRecord.enabledAt.toISOString() : null,
    disabledAt: contractRecord.disabledAt ? contractRecord.disabledAt.toISOString() : null,
    isHardware: contractRecord.isThirdPartyHardware || Boolean(contractRecord.product?.isHardware),
    productCode: contractRecord.product?.code ?? 'TERCEIRO',
    productName:
      contractRecord.product?.name ??
      formatThirdPartyProductLabel(contractRecord.thirdPartyName, contractRecord.thirdPartyManufacturer),
    consumerAccountId: contractRecord.consumerAccount.id,
    consumerAccountName: contractRecord.consumerAccount.name,
    consumerAccountKind: contractRecord.consumerAccount.kind as IntegratorAssetDto['consumerAccountKind'],
    latitude: contractRecord.latitude ? Number(contractRecord.latitude) : null,
    longitude: contractRecord.longitude ? Number(contractRecord.longitude) : null,
    accuracyMeters: contractRecord.accuracyMeters,
    installedAt: contractRecord.installedAt ? contractRecord.installedAt.toISOString() : null,
    addressSnapshot: contractRecord.addressSnapshot,
    childServices: contractRecord.childServices.map((childRecord) => ({
      id: childRecord.id,
      description: childRecord.description,
      status: childRecord.status,
      productCode: childRecord.product?.code ?? 'TERCEIRO',
      productName: childRecord.product?.name ?? 'Serviço',
      enabledAt: childRecord.enabledAt ? childRecord.enabledAt.toISOString() : null,
      disabledAt: childRecord.disabledAt ? childRecord.disabledAt.toISOString() : null,
    })),
  }));
}
