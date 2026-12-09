/**
 * Hardware próprio do cliente (Não Khroma, sem comodato) atua apenas como
 * host lógico para acoplar serviços Khroma e não gera cobrança de hardware.
 */
export function isNonBillableThirdPartyHardware(product: {
  readonly isHardware?: boolean;
  readonly hasComodato?: boolean;
}): boolean {
  return product.isHardware === true && product.hasComodato === false;
}

export function isThirdPartyHardwareAsset(asset: {
  readonly isThirdPartyHardware?: boolean;
  readonly product?: { readonly isHardware?: boolean; readonly hasComodato?: boolean } | null;
}): boolean {
  if (asset.isThirdPartyHardware) return true;
  if (asset.product == null) return false;
  return isNonBillableThirdPartyHardware(asset.product);
}

export function formatThirdPartyProductLabel(
  name: string | null | undefined,
  manufacturer: string | null | undefined,
): string {
  const baseName = name?.trim() || 'Equipamento próprio';
  const brand = manufacturer?.trim();
  return brand ? `Não Khroma — ${baseName} (${brand})` : `Não Khroma — ${baseName}`;
}

export const NON_KHROMA_TECHNICAL_REQUIREMENT =
  'Câmera IP com 2MP (1080p) com lente de, no mínimo, 2,8mm.';
