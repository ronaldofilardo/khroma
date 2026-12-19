import { validateBatchCodeFormat, validateSupplierInvoiceNumber } from './supplier-invoice-rules';

export type OpenBatchProductEntry = {
  readonly productId: string;
  readonly quantity: number;
};

type CreateOpenBatchValidationInput = {
  readonly code: string;
  readonly supplierId: string;
  readonly supplierInvoiceNumber?: string | null;
  readonly productEntries: readonly OpenBatchProductEntry[];
};

export function validateOpenBatchCreation(input: CreateOpenBatchValidationInput): {
  readonly valid: boolean;
  readonly error?: string;
} {
  const codeCheck = validateBatchCodeFormat(input.code ?? '');
  if (!codeCheck.valid) return codeCheck;
  const invoiceCheck = validateSupplierInvoiceNumber(input.supplierInvoiceNumber);
  if (!invoiceCheck.valid) return invoiceCheck;
  if (!input.supplierId) {
    return { valid: false, error: 'Fornecedor / Fornecedor deve ser selecionado.' };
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
