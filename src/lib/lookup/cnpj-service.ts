import { cnpjSchema, normalizeCnpj } from '@/lib/cnpj';

export type CnpjLookupResult = {
  readonly cnpj: string;
  readonly legalName: string;
  readonly tradeName: string;
  readonly cep: string;
  readonly street: string;
  readonly number: string;
  readonly neighborhood: string;
  readonly city: string;
  readonly state: string;
  readonly status: string;
  readonly statusDate: string;
  readonly phone: string;
};

const TIMEOUT_MS = 5000;

async function fetchBrasilApiCnpj(digits: string): Promise<CnpjLookupResult | null> {
  const res = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${digits}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
    next: { revalidate: 3600 },
  });
  if (!res.ok) return null;
  const data = (await res.json()) as Record<string, unknown>;

  return {
    cnpj: digits,
    legalName: String(data['razao_social'] ?? '').trim().slice(0, 160),
    tradeName: String(data['nome_fantasia'] ?? '').trim().slice(0, 160),
    cep: String(data['cep'] ?? '').replace(/\D/g, '').slice(0, 8),
    street: String(data['logradouro'] ?? '').trim().slice(0, 200),
    number: String(data['numero'] ?? '').trim().slice(0, 40),
    neighborhood: String(data['bairro'] ?? '').trim(),
    city: String(data['municipio'] ?? '').trim(),
    state: String(data['uf'] ?? '').trim(),
    status: String(data['descricao_situacao_cadastral'] ?? '').trim().slice(0, 80),
    statusDate: String(data['data_situacao_cadastral'] ?? '').trim().slice(0, 30),
    phone: String(data['ddd_telefone_1'] ?? '').trim().slice(0, 40),
  };
}

async function fetchReceitaWsCnpj(digits: string): Promise<CnpjLookupResult | null> {
  const res = await fetch(`https://receitaws.com.br/v1/cnpj/${digits}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
    next: { revalidate: 3600 },
  });
  if (!res.ok) return null;
  const data = (await res.json()) as Record<string, unknown>;
  if (data['status'] === 'ERROR') return null;

  return {
    cnpj: digits,
    legalName: String(data['nome'] ?? '').trim().slice(0, 160),
    tradeName: String(data['fantasia'] ?? '').trim().slice(0, 160),
    cep: String(data['cep'] ?? '').replace(/\D/g, '').slice(0, 8),
    street: String(data['logradouro'] ?? '').trim().slice(0, 200),
    number: String(data['numero'] ?? '').trim().slice(0, 40),
    neighborhood: String(data['bairro'] ?? '').trim(),
    city: String(data['municipio'] ?? '').trim(),
    state: String(data['uf'] ?? '').trim(),
    status: String(data['situacao'] ?? '').trim().slice(0, 80),
    statusDate: String(data['data_situacao'] ?? '').trim().slice(0, 30),
    phone: String(data['telefone'] ?? '').trim().slice(0, 40),
  };
}

/** Consulta CNPJ na BrasilAPI com fallback automático para ReceitaWS. */
export async function lookupCnpj(rawCnpj: string): Promise<CnpjLookupResult | null> {
  const parsed = cnpjSchema.safeParse(rawCnpj);
  if (!parsed.success) return null;
  const digits = normalizeCnpj(parsed.data);

  try {
    const primary = await fetchBrasilApiCnpj(digits);
    if (primary) return primary;
  } catch {
    // Fallback para ReceitaWS quando BrasilAPI falhar ou der timeout
  }

  try {
    return await fetchReceitaWsCnpj(digits);
  } catch {
    return null;
  }
}
