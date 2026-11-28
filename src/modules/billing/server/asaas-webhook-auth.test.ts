import { describe, expect, it } from 'vitest';
import { createHmac } from 'node:crypto';
import { isAsaasWebhookAuthorized } from './asaas-webhook-auth';

describe('asaas-webhook-auth (R-30 HMAC e Token)', () => {
  const secret = 'super-secret-webhook-key-12345';
  const body = JSON.stringify({ eventId: 'evt-1', type: 'PAYMENT_RECEIVED' });
  const validSignature = createHmac('sha256', secret).update(body).digest('hex');

  it('aceita requisição com assinatura HMAC-SHA256 válida sobre raw body', () => {
    expect(
      isAsaasWebhookAuthorized(body, { signature: validSignature }, secret),
    ).toBe(true);
  });

  it('rejeita HMAC adulterado ou com body diferente', () => {
    expect(
      isAsaasWebhookAuthorized(body + ' ', { signature: validSignature }, secret),
    ).toBe(false);
    expect(
      isAsaasWebhookAuthorized(body, { signature: 'invalid-signature' }, secret),
    ).toBe(false);
  });

  it('aceita requisição com token direto via timingSafeEqual', () => {
    expect(
      isAsaasWebhookAuthorized(body, { token: secret }, secret),
    ).toBe(true);
  });

  it('rejeita token incorreto ou segredo vazio', () => {
    expect(
      isAsaasWebhookAuthorized(body, { token: 'wrong-token' }, secret),
    ).toBe(false);
    expect(
      isAsaasWebhookAuthorized(body, { token: secret }, ''),
    ).toBe(false);
  });
});
