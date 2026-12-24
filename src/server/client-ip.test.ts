import { describe, expect, it } from 'vitest';
import { extractTrustedClientIp } from './client-ip';

describe('extractTrustedClientIp', () => {
  it.each([
    ['cf-connecting-ip', '203.0.113.10, 10.0.0.1', '203.0.113.10', 'cf-connecting-ip'],
    ['x-vercel-forwarded-for', '198.51.100.5', '198.51.100.5', 'x-vercel-forwarded-for'],
    ['x-real-ip', '192.0.2.7', '192.0.2.7', 'x-real-ip'],
  ])('prioriza cabeçalho confiável %s', (headerName, headerValue, expectedIp, expectedSource) => {
    const result = extractTrustedClientIp(new Headers({ [headerName]: headerValue }));
    expect(result).toEqual({ ip: expectedIp, source: expectedSource });
  });

  it.each([
    ['público antes de privado IPv4', '203.0.113.1, 10.0.0.1, 172.16.0.5, 192.168.1.2, 127.0.0.1', '203.0.113.1'],
    ['fallback para último hop privado', '10.0.0.1, 172.20.0.1', '172.20.0.1'],
    ['ignora IPv6 privado/mapped', '2001:db8::1, ::ffff:10.0.0.2, ::1, fc00::1, fd00::1', '2001:db8::1'],
  ])('extrai hop em x-forwarded-for: %s', (_label, headerValue, expectedIp) => {
    const result = extractTrustedClientIp(new Headers({ 'x-forwarded-for': headerValue }));
    expect(result).toEqual({ ip: expectedIp, source: 'x-forwarded-for-edge' });
  });

  it('retorna none quando não há cabeçalho válido', () => {
    expect(extractTrustedClientIp(new Headers({ 'x-real-ip': 'not-an-ip' }))).toEqual({
      ip: undefined,
      source: 'none',
    });
  });

  it('retorna none quando cabeçalhos estão vazios', () => {
    expect(extractTrustedClientIp(new Headers())).toEqual({ ip: undefined, source: 'none' });
  });
});
