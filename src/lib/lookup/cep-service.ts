import { normalizeCep } from '@/lib/cep';

export type CepLookupResult = {
  readonly cep: string;
  readonly street: string;
  readonly neighborhood: string;
  readonly city: string;
  readonly state: string;
};

const TIMEOUT_MS = 5000;

async function fetchViaCep(digits: string): Promise<CepLookupResult | null> {
  const res = await fetch(`https://viacep.com.br/ws/${digits}/json/`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
    next: { revalidate: 3600 },
  });
  if (!res.ok) return null;
  const data = (await res.json()) as Record<string, unknown>;
  if (data['erro']) return null;

  return {
    cep: digits,
    street: String(data['logradouro'] ?? ''),
    neighborhood: String(data['bairro'] ?? ''),
    city: String(data['localidade'] ?? ''),
    state: String(data['uf'] ?? ''),
  };
}

async function fetchBrasilApiCep(digits: string): Promise<CepLookupResult | null> {
  const res = await fetch(`https://brasilapi.com.br/api/cep/v1/${digits}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
    next: { revalidate: 3600 },
  });
  if (!res.ok) return null;
  const data = (await res.json()) as Record<string, unknown>;

  return {
    cep: digits,
    street: String(data['street'] ?? ''),
    neighborhood: String(data['neighborhood'] ?? ''),
    city: String(data['city'] ?? ''),
    state: String(data['state'] ?? ''),
  };
}

/** Consulta CEP no ViaCEP com fallback automático para BrasilAPI. */
export async function lookupCep(rawCep: string): Promise<CepLookupResult | null> {
  const digits = normalizeCep(rawCep);
  if (digits.length !== 8) return null;

  try {
    const primary = await fetchViaCep(digits);
    if (primary) return primary;
  } catch {
    // Fallback para BrasilAPI quando ViaCEP falhar ou der timeout
  }

  try {
    return await fetchBrasilApiCep(digits);
  } catch {
    return null;
  }
}
