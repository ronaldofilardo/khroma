import { describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { middleware } from './middleware';

describe('middleware CSP e CORS', () => {
  it('emite nonce único na CSP e encaminha o mesmo valor em x-nonce', () => {
    const request = new NextRequest('http://localhost:3000/painel', { method: 'GET' });
    const response = middleware(request);
    const csp = response.headers.get('Content-Security-Policy') ?? '';
    const forwardedNonce = response.headers.get('x-middleware-request-x-nonce') ?? '';

    expect(forwardedNonce.length).toBeGreaterThan(10);
    expect(csp).toContain(`'nonce-${forwardedNonce}'`);
    expect(csp).not.toContain("'unsafe-inline' 'nonce-");
  });

  it('bloqueia POST com Origin externo retornando 403', async () => {
    const request = new NextRequest('http://localhost:3000/painel', {
      method: 'POST',
      headers: {
        host: 'localhost:3000',
        origin: 'https://evil.example',
      },
    });
    const response = middleware(request);

    expect(response.status).toBe(403);
    const body = await response.json();
    expect(body.error.code).toBe('FORBIDDEN');
  });

  it('libera tiles OpenStreetMap apenas em img-src mantendo connect-src restrito a self', () => {
    const request = new NextRequest('http://localhost:3000/painel/simulador', { method: 'GET' });
    const response = middleware(request);
    const csp = response.headers.get('Content-Security-Policy') ?? '';

    expect(csp).toContain("img-src 'self' data: https://tile.openstreetmap.org");
    expect(csp).toContain("connect-src 'self'");
  });
});
