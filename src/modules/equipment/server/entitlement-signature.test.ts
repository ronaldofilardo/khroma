import { describe, it, expect, afterEach, vi } from 'vitest';
import {
  isXeqmateApiAuthorized,
  signEntitlementPayload,
  verifyEntitlementSignature,
} from './entitlement-signature';
import type { XeqmateEnvelopePayload } from '../domain/xeqmate-envelope-types';

const SAMPLE_PAYLOAD: XeqmateEnvelopePayload = {
  eventId: 'evt-1',
  partner: 'XEQMATE',
  trigger: 'LICENSE_ACTIVATED',
  target: {
    contractItemId: 'item-1',
    consumerAccountId: 'acc-1',
    hardwareOrigin: 'KHROMA',
    serialNumber: 'SN-100',
    productCode: 'KME-0202',
    serviceCode: 'KMS-0104',
  },
  entitlement: {
    authorized: true,
    status: 'ACTIVE',
    actionForPartner: 'STREAMING_ALLOWED',
    reason: 'OK',
    issuedAt: '2026-12-18T19:00:00.000Z',
    validUntil: '2026-12-18T20:00:00.000Z',
  },
};

describe('Entitlement Signature & XEQMATE Auth', () => {
  const originalSecret = process.env.XEQMATE_HMAC_SECRET;
  const originalToken = process.env.XEQMATE_API_TOKEN;

  afterEach(() => {
    process.env.XEQMATE_HMAC_SECRET = originalSecret;
    process.env.XEQMATE_API_TOKEN = originalToken;
  });

  it('marca SIMULATED_DEV quando XEQMATE_HMAC_SECRET não está configurado e valida assinatura', () => {
    delete process.env.XEQMATE_HMAC_SECRET;
    const signed = signEntitlementPayload(SAMPLE_PAYLOAD);
    expect(signed.signatureMode).toBe('SIMULATED_DEV');
    expect(verifyEntitlementSignature(SAMPLE_PAYLOAD, signed.signature)).toBe(true);
  });

  it('usa HMAC_SHA256 real quando XEQMATE_HMAC_SECRET está definido e rejeita assinatura adulterada', () => {
    process.env.XEQMATE_HMAC_SECRET = 'segredo-super-forte-xeqmate';
    const signed = signEntitlementPayload(SAMPLE_PAYLOAD);
    expect(signed.signatureMode).toBe('HMAC_SHA256');
    expect(verifyEntitlementSignature(SAMPLE_PAYLOAD, signed.signature)).toBe(true);
    expect(verifyEntitlementSignature(SAMPLE_PAYLOAD, '0'.repeat(64))).toBe(false);
  });

  it('falha fechado em produção quando XEQMATE_HMAC_SECRET não está configurado', () => {
    delete process.env.XEQMATE_HMAC_SECRET;
    vi.stubEnv('NODE_ENV', 'production');
    expect(() => signEntitlementPayload(SAMPLE_PAYLOAD)).toThrow('XEQMATE_HMAC_SECRET');
    vi.unstubAllEnvs();
  });

  it('valida token da API XEQMATE com timingSafeEqual', () => {
    process.env.XEQMATE_API_TOKEN = 'token-xeqmate-prod';
    expect(isXeqmateApiAuthorized('token-xeqmate-prod')).toBe(true);
    expect(isXeqmateApiAuthorized('token-errado')).toBe(false);
    expect(isXeqmateApiAuthorized(null)).toBe(false);
  });
});
