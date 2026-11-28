import { createHmac, timingSafeEqual } from 'node:crypto';

export type AsaasWebhookAuthHeaders = {
  readonly signature?: string | null;
  readonly token?: string | null;
};

/**
 * Validação de autenticidade do Webhook Asaas (R-30, R-31).
 * Suporta assinatura HMAC-SHA256 sobre o raw body e token seguro via timingSafeEqual.
 */
export function isAsaasWebhookAuthorized(
  rawBody: string,
  headers: AsaasWebhookAuthHeaders,
  secret: string | undefined = process.env.ASAAS_WEBHOOK_SECRET,
): boolean {
  if (!secret || secret.length === 0) return false;

  // 1. Verificação por HMAC-SHA256 sobre raw body (R-30)
  if (headers.signature) {
    const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
    const givenBuf = Buffer.from(headers.signature);
    const expectedBuf = Buffer.from(expected);
    if (givenBuf.length === expectedBuf.length && timingSafeEqual(givenBuf, expectedBuf)) {
      return true;
    }
  }

  // 2. Verificação por token compartilhado constante em bytes (R-30)
  if (headers.token) {
    const givenBuf = Buffer.from(headers.token);
    const expectedBuf = Buffer.from(secret);
    if (givenBuf.length === expectedBuf.length && timingSafeEqual(givenBuf, expectedBuf)) {
      return true;
    }
  }

  return false;
}
