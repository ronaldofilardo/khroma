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
    cache: 'no-store',
  });
  if (!res.ok) return null;
  const data = (await res.json()) as Record<string, unknown>;

  return {
    cnpj: digits,
    legalName: String(data['razao_social'] ?? ''),
    tradeName: String(data['nome_fantasia'] ?? ''),
    cep: String(data['cep'] ?? '').replace(/\D/g, ''),
    street: String(data['logradouro'] ?? ''),
    number: String(data['numero'] ?? ''),
    neighborhood: String(data['bairro'] ?? ''),
    city: String(data['municipio'] ?? ''),
    state: String(data['uf'] ?? ''),
    status: String(data['descricao_situacao_cadastral'] ?? ''),
    statusDate: String(data['data_situacao_cadastral'] ?? ''),
    phone: String(data['ddd_telefone_1'] ?? ''),
  };
}

async function fetchReceitaWsCnpj(digits: string): Promise<CnpjLookupResult | null> {
  const res = await fetch(`https://receitaws.com.br/v1/cnpj/${digits}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: 'no-store',
  });
  if (!res.ok) return null;
  const data = (await res.json()) as Record<string, unknown>;
  if (data['status'] === 'ERROR') return null;

  return {
    cnpj: digits,
    legalName: String(data['nome'] ?? ''),
    tradeName: String(data['fantasia'] ?? ''),
    cep: String(data['cep'] ?? '').replace(/\D/g, ''),
    street: String(data['logradouro'] ?? ''),
    number: String(data['numero'] ?? ''),
    neighborhood: String(data['bairro'] ?? ''),
    city: String(data['municipio'] ?? ''),
    state: String(data['uf'] ?? ''),
    status: String(data['situacao'] ?? ''),
    statusDate: String(data['data_situacao'] ?? ''),
    phone: String(data['telefone'] ?? ''),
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
