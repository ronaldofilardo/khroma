type ComboRequestValidationInput = {
  readonly isCombo: boolean;
  readonly comboCamerasCount?: number | null;
  readonly consumerAccountId?: string | null;
  readonly comboCameraProductId?: string | null;
};

export function validateComboRequestInput(
  input: ComboRequestValidationInput,
): { readonly valid: boolean; readonly error?: string } {
  if (!input.isCombo) return { valid: true };

  if (
    input.comboCamerasCount === undefined ||
    input.comboCamerasCount === null ||
    !Number.isInteger(input.comboCamerasCount) ||
    input.comboCamerasCount < 1 ||
    input.comboCamerasCount > 8
  ) {
    return { valid: false, error: 'A personalização requer entre 1 e 8 câmeras acopladas.' };
  }

  if (!input.consumerAccountId || input.consumerAccountId.trim().length === 0) {
    return { valid: false, error: 'Selecione o cliente vinculado ao atendimento da personalização.' };
  }

  if (!input.comboCameraProductId || input.comboCameraProductId.trim().length === 0) {
    return { valid: false, error: 'Selecione o modelo da câmera que compõe a personalização.' };
  }

  return { valid: true };
}
