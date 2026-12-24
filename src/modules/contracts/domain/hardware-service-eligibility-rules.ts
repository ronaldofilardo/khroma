export type HardwareCategory = 'CAMERA' | 'CONECTIVIDADE' | 'TOTEM' | 'PAINEL' | 'OUTRO';

export const APP_PERSONALIZATION_SERVICE_CODE = 'KMS-0101';

export type HardwareServiceEligibilityInput = {
  readonly isHardware?: boolean | null;
  readonly hardwareCategory?: HardwareCategory | null;
  readonly isThirdPartyHardware?: boolean | null;
  readonly thirdPartyCategory?: HardwareCategory | null;
};

/**
 * Regra única: somente hardware de categoria CAMERA (Khroma ou terceiro)
 * pode receber serviços complementares.
 */
export function canHardwareReceiveServices(
  target: HardwareServiceEligibilityInput | null | undefined,
): boolean {
  if (!target) return false;
  if (target.isThirdPartyHardware) {
    return target.thirdPartyCategory === 'CAMERA';
  }
  return target.isHardware === true && target.hardwareCategory === 'CAMERA';
}

export function isAppPersonalizationServiceCode(code: string | null | undefined): boolean {
  return code === APP_PERSONALIZATION_SERVICE_CODE;
}
