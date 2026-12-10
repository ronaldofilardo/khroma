const TRANSPORT_INVOICE_PATTERN = /^[A-Za-z0-9./\- ]+$/;

export function validateTransportInvoiceNumber(
  raw?: string | null,
  required = true,
): { readonly valid: boolean; readonly normalized: string | null; readonly error?: string } {
  const trimmed = raw?.trim() ?? '';
  if (!trimmed) {
    if (required) {
      return {
        valid: false,
        normalized: null,
        error: 'Informe a NF de transporte / remessa para registrar o despacho.',
      };
    }
    return { valid: true, normalized: null };
  }
  if (trimmed.length < 3) {
    return {
      valid: false,
      normalized: null,
      error: 'NF de transporte / remessa deve ter ao menos 3 caracteres.',
    };
  }
  if (trimmed.length > 100) {
    return {
      valid: false,
      normalized: null,
      error: 'NF de transporte / remessa deve ter no máximo 100 caracteres.',
    };
  }
  if (!TRANSPORT_INVOICE_PATTERN.test(trimmed)) {
    return {
      valid: false,
      normalized: null,
      error: 'NF de transporte / remessa contém caracteres inválidos.',
    };
  }
  return { valid: true, normalized: trimmed };
}
