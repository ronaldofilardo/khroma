import { randomUUID } from 'node:crypto';

export interface CreateAsaasBoletoInput {
  readonly amount: number;
  readonly dueDate: Date;
  readonly description: string;
  readonly externalReference: string;
  readonly asaasCustomerId?: string | null;
}

/**
 * Cria cobrança de boleto no Asaas quando configurado em produção com cliente vinculado.
 * Fora de produção ou sem cliente Asaas vinculado, gera identificador simulado determinístico.
 */
export async function createAsaasBoleto(
  input: CreateAsaasBoletoInput,
  apiKey: string | undefined = process.env.ASAAS_API_KEY,
): Promise<string> {
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd || !apiKey || !input.asaasCustomerId) {
    return `asaas_sim_${randomUUID()}`;
  }

  const baseUrl = process.env.ASAAS_API_URL || 'https://api.asaas.com/v3';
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
