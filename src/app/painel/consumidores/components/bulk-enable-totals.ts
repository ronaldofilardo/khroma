import type { AssetDto } from '@/app/painel/consumidores/dto';

export type ComodatoPreviewEntry = {
  readonly id: string;
  readonly description: string;
  readonly serialNumber: string;
  readonly installmentAmount: number | null;
};

export type FirstBoletoPreviewTotals = {
  readonly servicesTotal: number;
  readonly comodatoHardwares: readonly ComodatoPreviewEntry[];
  readonly comodatoTotal: number;
  readonly estimatedTotal: number;
};

/** Resolve hardwares em comodato ligados aos serviços elegíveis e soma 1ªs licenças + 1ª parcela. */
export function computeFirstBoletoPreview(
  eligibleServices: readonly AssetDto[],
  allItems: readonly AssetDto[],
): FirstBoletoPreviewTotals {
  const servicesTotal = eligibleServices.reduce((sum, asset) => sum + (asset.currentPrice ?? 0), 0);
  const parentIds = new Set(
    eligibleServices.map((asset) => asset.parentItemId).filter((id): id is string => Boolean(id)),
  );
  const kitIds = new Set(
    eligibleServices.map((asset) => asset.equipmentKitId).filter((id): id is string => Boolean(id)),
  );

  const seenIds = new Set<string>();
  const comodatoHardwares: ComodatoPreviewEntry[] = [];
  for (const entry of allItems) {
    if (!entry.isHardware || !entry.hasComodato || entry.isThirdPartyHardware) continue;
    if (!entry.serialNumber || entry.replacedByItemId !== null) continue;
    const matchesParent = parentIds.has(entry.id);
    const matchesKit = entry.equipmentKitId !== null && kitIds.has(entry.equipmentKitId);
    if ((!matchesParent && !matchesKit) || seenIds.has(entry.id)) continue;
    seenIds.add(entry.id);
    comodatoHardwares.push({
      id: entry.id,
      description: entry.description,
      serialNumber: entry.serialNumber,
      installmentAmount: entry.estimatedComodatoInstallment ?? null,
    });
  }

  const comodatoTotal = comodatoHardwares.reduce((sum, hw) => sum + (hw.installmentAmount ?? 0), 0);
  return {
    servicesTotal: Math.round(servicesTotal * 100) / 100,
    comodatoHardwares,
    comodatoTotal: Math.round(comodatoTotal * 100) / 100,
    estimatedTotal: Math.round((servicesTotal + comodatoTotal) * 100) / 100,
  };
}
