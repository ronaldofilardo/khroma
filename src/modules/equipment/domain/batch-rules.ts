import type { EquipmentStatus } from '@/modules/equipment/domain/equipment-status';
import { validateBatchCodeFormat, validateSupplierInvoiceNumber } from './supplier-invoice-rules';

export type BatchProductEntry = {
  readonly productId: string;
  readonly quantity: number;
  readonly serialNumbers: readonly string[];
};

type CreateBatchValidationInput = {
  readonly code: string;
  readonly supplierId: string;
  readonly supplierInvoiceNumber?: string | null;
  readonly productEntries: readonly BatchProductEntry[];
};

type DispatchToDistributorValidationInput = {
  readonly distributor: { readonly isDistributor: boolean } | null;
  readonly currentStatus: EquipmentStatus;
};

export function validateBatchCreation(input: CreateBatchValidationInput): {
  readonly valid: boolean;
  readonly error?: string;
} {
  const codeCheck = validateBatchCodeFormat(input.code ?? '');
  if (!codeCheck.valid) return codeCheck;
  const invoiceCheck = validateSupplierInvoiceNumber(input.supplierInvoiceNumber);
  if (!invoiceCheck.valid) return invoiceCheck;
  if (!input.supplierId) return { valid: false, error: 'Fornecedor / SPE deve ser selecionado.' };
  if (!input.productEntries || input.productEntries.length === 0) {
    return { valid: false, error: 'Adicione ao menos um produto à remessa do lote.' };
  }

  const seen = new Set<string>();
  for (const entry of input.productEntries) {
    if (!entry.productId) return { valid: false, error: 'Selecione o produto de hardware para todos os itens.' };
    if (!entry.quantity || entry.quantity <= 0) return { valid: false, error: 'Quantidade deve ser maior que zero.' };
    const filledSerials = entry.serialNumbers.map((raw) => raw.trim()).filter((serial) => serial.length > 0);
    if (filledSerials.length > entry.quantity) {
      return { valid: false, error: `Quantidade de seriais informados excede a quantidade (${entry.quantity}).` };
    }
    for (const serial of filledSerials) {
      if (seen.has(serial)) return { valid: false, error: `Número de série duplicado no lote: ${serial}.` };
      seen.add(serial);
    }
  }
  return { valid: true };
}

export function validateCentralDispatch(input: DispatchToDistributorValidationInput): {
  readonly valid: boolean;
  readonly error?: string;
} {
  if (!input.distributor?.isDistributor) {
    return { valid: false, error: 'Apenas distribuidores autorizados podem receber remessas.' };
  }
  if (input.currentStatus !== 'EM_ESTOQUE') {
    return { valid: false, error: 'Apenas equipamentos em estoque central podem ser despachados.' };
  }
  return { valid: true };
}
