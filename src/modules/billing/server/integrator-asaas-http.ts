import { ValidationError } from '@/server/errors';
import { AsaasApiError, extractAsaasErrorText, sanitizeAsaasMessage } from './integrator-asaas-errors';

export { AsaasApiError };
export type AsaasEnvironment = 'PRODUCTION' | 'SANDBOX';

export function resolveAsaasBaseUrl(environment: AsaasEnvironment): string {
  return environment === 'SANDBOX'
    ? 'https://api-sandbox.asaas.com/v3'
    : 'https://api.asaas.com/v3';
}

export function resolveWebhookPublicUrl(webhookSlug: string): string {
  const configured = process.env.APP_URL?.trim();
  const vercelFallback = process.env.VERCEL_URL?.trim();
  const base =
    configured && configured.length > 0
      ? configured.replace(/\/+$/, '')
      : vercelFallback && vercelFallback.length > 0
        ? `https://${vercelFallback.replace(/^https?:\/\//, '').replace(/\/+$/, '')}`
        : '';

  if (base.length === 0) {
    throw new ValidationError(
      'APP_URL não configurada no servidor: não é possível registrar o webhook no Asaas.',
    );
  }
  return `${base}/api/webhooks/asaas/${encodeURIComponent(webhookSlug)}`;
}

export type AsaasRequestOptions = {
  readonly environment: AsaasEnvironment;
  readonly apiKey: string;
  readonly method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  readonly path: string;
  readonly body?: unknown;
  readonly timeoutMs?: number;
};

function safeJsonParse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}

export async function asaasRequest<T>(options: AsaasRequestOptions): Promise<T> {
  const url = `${resolveAsaasBaseUrl(options.environment)}${options.path}`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), options.timeoutMs ?? 5000);
  try {
    const response = await fetch(url, {
      method: options.method,
      headers: { access_token: options.apiKey, 'Content-Type': 'application/json' },
      ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
      signal: controller.signal,
    });
    const text = await response.text();
    const parsed: unknown = text.length > 0 ? safeJsonParse(text) : {};
    if (!response.ok) {
      const message = extractAsaasErrorText(parsed, response.status, options.apiKey);
      throw new AsaasApiError(message, response.status, response.status === 429 || response.status >= 500);
    }
    return parsed as T;
  } catch (error) {
    if (error instanceof AsaasApiError) throw error;
    const rawMsg = error instanceof Error ? error.message : 'Erro de rede ao consultar o Asaas.';
    throw new AsaasApiError(sanitizeAsaasMessage(rawMsg, options.apiKey), 0, true);
  } finally {
    clearTimeout(timeoutId);
  }
}
