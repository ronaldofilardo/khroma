const SUPPLIER_INVOICE_PATTERN = /^[A-Za-z0-9./\- ]+$/;
const DIGITS_ONLY_PATTERN = /^\d+$/;

export function validateSupplierInvoiceNumber(raw?: string | null): {
  readonly valid: boolean;
  readonly error?: string;
} {
  const trimmed = raw?.trim() ?? '';
  if (!trimmed) return { valid: true };
  if (trimmed.length > 100) {
    return { valid: false, error: 'NF do fornecedor deve ter no máximo 100 caracteres.' };
  }
  if (!SUPPLIER_INVOICE_PATTERN.test(trimmed)) {
    return { valid: false, error: 'NF do fornecedor contém caracteres inválidos.' };
  }
  return { valid: true };
}

export function validateBatchCodeFormat(code: string): {
  readonly valid: boolean;
  readonly error?: string;
} {
  const trimmed = code.trim();
  if (trimmed.length < 3) {
    return { valid: false, error: 'Código do lote deve ter ao menos 3 caracteres.' };
  }
  if (DIGITS_ONLY_PATTERN.test(trimmed)) {
    return {
      valid: false,
      error: 'Código do lote não pode conter apenas dígitos; informe o número no campo NF do Fornecedor.',
    };
  }
  return { valid: true };
}
