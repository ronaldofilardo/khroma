import { ValidationError } from '@/server/errors';
import { z } from 'zod';
import type { BatchDispatchEntry } from './domain/batch-dispatch-rules';
import { validateTransportInvoiceNumber } from './domain/dispatch-document-rules';
import { safeParseJsonArray } from './server/equipment-action-error';

const singleDispatchSchema = z.object({
  requestId: z.string().trim().min(1, 'Solicitação inválida.'),
  serialNumbers: z.array(z.string().trim().min(1)).min(1, 'Selecione ao menos um número de série.'),
});

const batchDispatchSchema = z
  .array(singleDispatchSchema)
  .min(1, 'Selecione ao menos um pedido para despachar em lote.');

const manualCentralDispatchSchema = z.object({
  distributorOrgId: z.string().trim().min(1, 'Selecione um gestor distribuidor para despacho.'),
  serialNumbers: z.array(z.string().trim().min(1)).min(1, 'Nenhum equipamento selecionado.'),
});

function splitSerialCsv(raw: FormDataEntryValue | null): string[] {
  if (typeof raw !== 'string') return [];
  return raw.split(/[\r\n,;]+/).map((serial) => serial.trim()).filter(Boolean);
}

function parseOptionalInvoice(formData: FormData): string | null {
  const raw = String(formData.get('transportInvoiceNumber') ?? '');
  const check = validateTransportInvoiceNumber(raw, false);
  if (!check.valid) throw new ValidationError(check.error ?? 'Dados inválidos.');
  return check.normalized;
}

export function parseSingleDispatchFormData(
  formData: FormData,
): BatchDispatchEntry & { readonly transportInvoiceNumber: string | null } {
  const parsed = singleDispatchSchema.safeParse({
    requestId: String(formData.get('requestId') ?? ''),
    serialNumbers: splitSerialCsv(formData.get('serialNumbers')),
  });
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? 'Dados de despacho inválidos.');
  }
  return { ...parsed.data, transportInvoiceNumber: parseOptionalInvoice(formData) };
}

export function parseBatchDispatchFormData(formData: FormData): {
  readonly entries: BatchDispatchEntry[];
  readonly transportInvoiceNumber: string | null;
} {
  const rawJson = String(formData.get('itemsJson') ?? '[]');
  const parsedJson = safeParseJsonArray(rawJson, 'Seleção em lote inválida.');
  const parsed = batchDispatchSchema.safeParse(parsedJson);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? 'Seleção em lote inválida.');
  }
  return { entries: parsed.data, transportInvoiceNumber: parseOptionalInvoice(formData) };
}

export function parseManualCentralDispatchFormData(formData: FormData): {
  readonly distributorOrgId: string;
  readonly serialNumbers: string[];
  readonly transportInvoiceNumber: string | null;
} {
  const parsed = manualCentralDispatchSchema.safeParse({
    distributorOrgId: String(formData.get('distributorOrgId') ?? ''),
    serialNumbers: splitSerialCsv(formData.get('serialNumbers')),
  });
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? 'Dados de despacho avulso inválidos.');
  }
  return { ...parsed.data, transportInvoiceNumber: parseOptionalInvoice(formData) };
}
