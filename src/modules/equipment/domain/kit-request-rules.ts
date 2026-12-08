type KitRequestValidationInput = {
  readonly isKit: boolean;
  readonly kitCamerasCount?: number | null;
  readonly consumerAccountId?: string | null;
  readonly kitCameraProductId?: string | null;
};

export function validateKitRequestInput(
  input: KitRequestValidationInput,
): { readonly valid: boolean; readonly error?: string } {
  if (!input.isKit) return { valid: true };

  if (
    input.kitCamerasCount === undefined ||
    input.kitCamerasCount === null ||
    !Number.isInteger(input.kitCamerasCount) ||
    input.kitCamerasCount < 1 ||
    input.kitCamerasCount > 8
  ) {
    return { valid: false, error: 'O kit requer entre 1 e 8 câmeras acopladas.' };
  }

  if (!input.consumerAccountId || input.consumerAccountId.trim().length === 0) {
    return { valid: false, error: 'Selecione o cliente vinculado ao atendimento do kit.' };
  }

  if (!input.kitCameraProductId || input.kitCameraProductId.trim().length === 0) {
    return { valid: false, error: 'Selecione o modelo da câmera que compõe o kit.' };
  }

  return { valid: true };
}
