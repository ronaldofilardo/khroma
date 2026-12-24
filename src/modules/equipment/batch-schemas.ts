import { ValidationError } from '@/server/errors';
import { z } from 'zod';

const batchProductEntrySchema = z.object({
  productId: z.string().min(1, 'Selecione o produto de hardware.'),
  quantity: z.coerce.number().int().positive('Quantidade deve ser maior que zero.'),
  serialNumbers: z.array(z.string()).default([]),
});

const openBatchProductEntrySchema = z.object({
  productId: z.string().min(1, 'Selecione o produto de hardware.'),
  quantity: z.coerce.number().int().positive('Quantidade esperada deve ser maior que zero.'),
});

function parseEntriesJson<T>(raw: FormDataEntryValue | null, schema: z.ZodType<T[]>): T[] {
  const text = typeof raw === 'string' ? raw : '[]';
  const parsedJson: unknown = JSON.parse(text);
  const result = schema.safeParse(parsedJson);
  if (!result.success) {
    throw new ValidationError(result.error.issues[0]?.message ?? 'Itens do lote inválidos.');
  }
  return result.data;
}

const batchHeaderSchema = z.object({
  code: z.string().trim().min(3, 'Código do lote deve ter ao menos 3 caracteres.'),
  supplierId: z.string().trim().min(1, 'Fornecedor / Fornecedor deve ser selecionado.'),
  supplierInvoiceNumber: z.string().trim().max(100, 'NF do fornecedor deve ter no máximo 100 caracteres.').optional(),
  notes: z.string().optional(),
});

export function parseCreateBatchFormData(formData: FormData) {
  const header = batchHeaderSchema.safeParse({
    code: String(formData.get('code') ?? ''),
    supplierId: String(formData.get('supplierId') ?? ''),
    supplierInvoiceNumber: String(formData.get('supplierInvoiceNumber') ?? ''),
    notes: String(formData.get('notes') ?? ''),
  });
  if (!header.success) throw new ValidationError(header.error.issues[0]?.message ?? 'Dados do lote inválidos.');
  const productEntries = parseEntriesJson(formData.get('productEntriesJson'), z.array(batchProductEntrySchema).min(1));
  return { ...header.data, productEntries };
}

export function parseCreateOpenBatchFormData(formData: FormData) {
  const header = batchHeaderSchema.safeParse({
    code: String(formData.get('code') ?? ''),
    supplierId: String(formData.get('supplierId') ?? ''),
    supplierInvoiceNumber: String(formData.get('supplierInvoiceNumber') ?? ''),
    notes: String(formData.get('notes') ?? ''),
  });
  if (!header.success) throw new ValidationError(header.error.issues[0]?.message ?? 'Dados do lote inválidos.');
  const productEntries = parseEntriesJson(
    formData.get('productEntriesJson'),
    z.array(openBatchProductEntrySchema).min(1),
  );
  return { ...header.data, productEntries };
}
