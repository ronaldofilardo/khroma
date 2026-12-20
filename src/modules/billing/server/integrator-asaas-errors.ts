export class AsaasApiError extends Error {
  readonly status: number;
  readonly isTransient: boolean;

  constructor(message: string, status: number, isTransient: boolean) {
    super(message);
    this.name = 'AsaasApiError';
    this.status = status;
    this.isTransient = isTransient;
  }
}

export function sanitizeAsaasMessage(raw: string, apiKey: string): string {
  const trimmedKey = apiKey.trim();
  const masked = trimmedKey.length > 0 ? raw.replaceAll(trimmedKey, '***') : raw;
  return masked.slice(0, 280);
}

export function extractAsaasErrorText(payload: unknown, status: number, apiKey: string): string {
  if (typeof payload === 'object' && payload !== null && 'errors' in payload) {
    const errors = (payload as { errors?: unknown }).errors;
    if (Array.isArray(errors)) {
      const descriptions = errors
        .map((entry) =>
          typeof entry === 'object' && entry !== null && 'description' in entry
            ? String((entry as { description: unknown }).description)
            : '',
        )
        .filter((text) => text.length > 0);
      if (descriptions.length > 0) return sanitizeAsaasMessage(descriptions.join(' '), apiKey);
    }
  }
  if (status === 401 || status === 403) return 'Chave de API inválida ou sem permissão no Asaas.';
  if (status === 429) return 'Limite de requisições do Asaas atingido. Tente novamente em instantes.';
  return `Falha na comunicação com o Asaas (HTTP ${status}).`;
}
