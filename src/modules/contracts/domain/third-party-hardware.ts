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

export const NON_KHROMA_TECHNICAL_REQUIREMENT =
  'Câmera IP com 2MP (1080p) com lente de, no mínimo, 2,8mm.';
