export type OpenBatchProductEntry = {
  readonly productId: string;
  readonly quantity: number;
};

export type CreateOpenBatchValidationInput = {
  readonly code: string;
  readonly supplierId: string;
  readonly productEntries: readonly OpenBatchProductEntry[];
};

export function validateOpenBatchCreation(input: CreateOpenBatchValidationInput): {
  readonly valid: boolean;
  readonly error?: string;
} {
  if (!input.code || input.code.trim().length < 3) {
    return { valid: false, error: 'Código do lote deve ter ao menos 3 caracteres.' };
  }
  if (!input.supplierId) {
    return { valid: false, error: 'Fornecedor / SPE deve ser selecionado.' };
  }
  if (!input.productEntries || input.productEntries.length === 0) {
    return { valid: false, error: 'Adicione ao menos um produto à remessa do lote.' };
  }

  for (const entry of input.productEntries) {
    if (!entry.productId) {
      return { valid: false, error: 'Selecione o produto de hardware para todos os produtos.' };
    }
    if (!entry.quantity || entry.quantity <= 0) {
      return { valid: false, error: 'Quantidade esperada deve ser maior que zero.' };
    }
  }

  return { valid: true };
}
