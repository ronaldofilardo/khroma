/**
 * DTOs de leitura dos ativos do Integrador no painel do Gestor,
 * com a apuração de contadores de hardware/serviço (R-03: modelo e
 * sumarização puros, separados da consulta em `manager-assets-service`).
 */
export type IntegratorAssetDto = {
  readonly id: string;
  readonly description: string;
  readonly serialNumber: string | null;
  readonly status: 'LIGADO' | 'DESLIGADO';
  readonly enabledAt: string | null;
  readonly disabledAt: string | null;
  readonly isHardware: boolean;
  readonly productCode: string;
  readonly productName: string;
  readonly consumerAccountId: string;
  readonly consumerAccountName: string;
  readonly consumerAccountKind: string;
  readonly latitude: number | null;
  readonly longitude: number | null;
  readonly accuracyMeters: number | null;
  readonly installedAt: string | null;
  readonly addressSnapshot: string | null;
  readonly childServices: readonly {
    readonly id: string;
    readonly description: string;
    readonly status: 'LIGADO' | 'DESLIGADO';
    readonly productCode: string;
    readonly productName: string;
    readonly enabledAt: string | null;
    readonly disabledAt: string | null;
  }[];
};

export type IntegratorAssetCounts = {
  readonly totalHardwares: number;
  readonly totalServices: number;
  readonly activeHardwares: number;
  readonly activeServices: number;
};

export type IntegratorAssetsSummaryDto = IntegratorAssetCounts & {
  readonly integratorId: string;
  readonly integratorName: string;
  readonly managerId: string | null;
  readonly managerName: string | null;
  readonly assets: readonly IntegratorAssetDto[];
};

/** Apura totais e ativos de hardware/serviço, incluindo serviços filhos. */
export function summarizeIntegratorAssets(
  assets: readonly IntegratorAssetDto[],
): IntegratorAssetCounts {
  const totalHardwares = assets.filter((asset) => asset.isHardware).length;
  const activeHardwares = assets.filter(
    (asset) => asset.isHardware && asset.status === 'LIGADO',
  ).length;

  let totalServices = assets.filter((asset) => !asset.isHardware).length;
  let activeServices = assets.filter(
    (asset) => !asset.isHardware && asset.status === 'LIGADO',
  ).length;

  for (const asset of assets) {
    totalServices += asset.childServices.length;
    activeServices += asset.childServices.filter(
      (serviceRecord) => serviceRecord.status === 'LIGADO',
    ).length;
  }

  return { totalHardwares, totalServices, activeHardwares, activeServices };
}
