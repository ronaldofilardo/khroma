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

/**
 * Cria cobrança de boleto no Asaas global (fail-closed em produção/staging).
 * Simulação (`asaas_sim_*`) só ocorre em NODE_ENV=test ou com ASAAS_ALLOW_SIMULATION=true fora de prod.
 */
export async function createAsaasBoleto(
  input: CreateAsaasBoletoInput,
  apiKey: string | undefined = process.env.ASAAS_API_KEY,
): Promise<string> {
  if (!apiKey || !input.asaasCustomerId) {
    if (canSimulateAsaasBoleto()) return `asaas_sim_${randomUUID()}`;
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
      headers: {
        access_token: apiKey,
        'Content-Type': 'application/json',
      },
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
    const data = (await response.json()) as { id?: string };
    if (!data.id) {
      throw new Error('Asaas retornou cobrança sem identificador.');
    }
    return data.id;
  } finally {
    clearTimeout(timeoutId);
  }
}
