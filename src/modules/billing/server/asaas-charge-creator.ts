import { randomUUID } from 'node:crypto';
import { ValidationError } from '@/server/errors';

export interface CreateAsaasBoletoInput {
  readonly amount: number;
  readonly dueDate: Date;
  readonly description: string;
  readonly externalReference: string;
  readonly asaasCustomerId?: string | null;
}

export function canSimulateAsaasBoleto(): boolean {
  if (process.env.NODE_ENV === 'test') return true;
  return process.env.NODE_ENV !== 'production' && process.env.ASAAS_ALLOW_SIMULATION === 'true';
}

export function resolveGlobalAsaasBaseUrl(): string {
  return (
    process.env.ASAAS_API_URL ||
    (process.env.NODE_ENV === 'production'
      ? 'https://api.asaas.com/v3'
      : 'https://sandbox.asaas.com/api/v3')
  );
}

export interface CreateAsaasBoletoResult {
  readonly id: string;
  readonly invoiceUrl: string | null;
  readonly bankSlipUrl: string | null;
}

function safeHttpsUrl(value: unknown): string | null {
  return typeof value === 'string' && value.startsWith('https://') ? value : null;
}

/**
 * Cria cobrança de boleto no Asaas global (fail-closed em produção/staging),
 * retornando também as URLs seguras (`https://`) de boleto/fatura.
 */
export async function createAsaasBoletoWithDetails(
  input: CreateAsaasBoletoInput,
  apiKey: string | undefined = process.env.ASAAS_API_KEY,
): Promise<CreateAsaasBoletoResult> {
  if (!apiKey || !input.asaasCustomerId) {
    if (canSimulateAsaasBoleto()) {
      return { id: `asaas_sim_${randomUUID()}`, invoiceUrl: null, bankSlipUrl: null };
    }
    if (!apiKey) {
      throw new ValidationError('Chave ASAAS_API_KEY não configurada para emissão real de boleto.');
    }
    throw new ValidationError('Cliente Asaas (asaasCustomerId) ausente para emissão real de boleto.');
  }

  const baseUrl = resolveGlobalAsaasBaseUrl();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(`${baseUrl}/payments`, {
      method: 'POST',
      headers: { access_token: apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer: input.asaasCustomerId,
        billingType: 'BOLETO',
        value: input.amount,
        dueDate: input.dueDate.toISOString().slice(0, 10),
        description: input.description,
        externalReference: input.externalReference,
      }),
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`Falha ao criar cobrança no Asaas (HTTP ${response.status}).`);
    }
    const data = (await response.json()) as { id?: string; invoiceUrl?: unknown; bankSlipUrl?: unknown };
    if (!data.id) {
      throw new Error('Asaas retornou cobrança sem identificador.');
    }
    return {
      id: data.id,
      invoiceUrl: safeHttpsUrl(data.invoiceUrl),
      bankSlipUrl: safeHttpsUrl(data.bankSlipUrl),
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function createAsaasBoleto(
  input: CreateAsaasBoletoInput,
  apiKey: string | undefined = process.env.ASAAS_API_KEY,
): Promise<string> {
  const created = await createAsaasBoletoWithDetails(input, apiKey);
  return created.id;
}
