import { createHmac, timingSafeEqual } from 'node:crypto';
import type { XeqmateEnvelopePayload } from '../domain/xeqmate-envelope-types';

const DEV_SIMULATION_KEY = 'khroma-dev-simulator-only';

function resolveSigningSecret(): { secret: string; mode: 'HMAC_SHA256' | 'SIMULATED_DEV' } {
  const configured = process.env.XEQMATE_HMAC_SECRET?.trim() ?? '';
  if (configured.length > 0) {
    return { secret: configured, mode: 'HMAC_SHA256' };
  }
  if (process.env.NODE_ENV === 'test') {
    return { secret: DEV_SIMULATION_KEY, mode: 'SIMULATED_DEV' };
  }
  throw new Error('XEQMATE_HMAC_SECRET não configurado para assinatura de entitlement.');
}

function computeHmac(payload: XeqmateEnvelopePayload, secret: string): string {
  return createHmac('sha256', secret).update(JSON.stringify(payload)).digest('hex');
}

export function signEntitlementPayload(payload: XeqmateEnvelopePayload): {
  readonly signature: string;
  readonly signatureMode: 'HMAC_SHA256' | 'SIMULATED_DEV';
} {
  const { secret, mode } = resolveSigningSecret();
  return {
    signature: computeHmac(payload, secret),
    signatureMode: mode,
  };
}

export function verifyEntitlementSignature(
  payload: XeqmateEnvelopePayload,
  signature: string,
): boolean {
  const { secret } = resolveSigningSecret();
  const expected = computeHmac(payload, secret);
  const expectedBuf = Buffer.from(expected, 'utf8');
  const receivedBuf = Buffer.from(signature, 'utf8');
  if (expectedBuf.length !== receivedBuf.length) {
    return false;
  }
  return timingSafeEqual(expectedBuf, receivedBuf);
}

export function isXeqmateApiAuthorized(tokenHeader: string | null): boolean {
  const expectedToken = process.env.XEQMATE_API_TOKEN?.trim() ?? '';
  const providedToken = tokenHeader?.trim() ?? '';
  if (expectedToken.length === 0 || providedToken.length === 0) {
    return false;
  }
  const expectedBuf = Buffer.from(expectedToken, 'utf8');
  const providedBuf = Buffer.from(providedToken, 'utf8');
  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }
  return timingSafeEqual(expectedBuf, providedBuf);
}
