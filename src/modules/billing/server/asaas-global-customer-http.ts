import { decryptField } from '@/lib/encrypt';
import { resolveGlobalAsaasBaseUrl } from './asaas-charge-creator';

export function onlyDigits(raw: string | null | undefined): string {
  return (raw ?? '').replace(/\D+/g, '');
}

export function decryptOptionalDocument(encrypted: string | null | undefined): string {
  if (!encrypted) return '';
  try {
    return decryptField(encrypted);
  } catch {
    return '';
  }
}

export async function createGlobalAsaasCustomer(input: {
  readonly name: string;
  readonly cpfCnpj: string;
  readonly email?: string | null;
  readonly phone?: string | null;
  readonly externalReference: string;
  readonly apiKey: string;
}): Promise<string> {
  const baseUrl = resolveGlobalAsaasBaseUrl();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(`${baseUrl}/customers`, {
      method: 'POST',
      headers: { access_token: input.apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: input.name,
        cpfCnpj: input.cpfCnpj,
        ...(input.email ? { email: input.email } : {}),
        ...(input.phone ? { mobilePhone: input.phone } : {}),
        externalReference: input.externalReference,
      }),
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`Falha ao cadastrar cliente no Asaas (HTTP ${response.status}).`);
    }
    const data = (await response.json()) as { id?: string };
    if (!data.id) throw new Error('Asaas retornou cliente sem identificador.');
    return data.id;
  } finally {
    clearTimeout(timeoutId);
  }
}
