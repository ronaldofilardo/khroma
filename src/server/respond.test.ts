import { describe, expect, it } from 'vitest';
import { RateLimitedError, ValidationError } from './errors';
import { successResponse, toHttpResponse } from './respond';

describe('respond e errors', () => {
  it('monta envelope de sucesso com e sem mensagem', () => {
    expect(successResponse({ ok: 1 })).toEqual({ success: true, data: { ok: 1 } });
    expect(successResponse({ ok: 1 }, 'Feito')).toEqual({ success: true, data: { ok: 1 }, message: 'Feito' });
  });

  it('converte AppError com details em HTTP response com correlationId', async () => {
    const response = toHttpResponse(new ValidationError('Inválido', { email: ['obrigatório'] }), 'corr-1');
    expect(response.status).toBe(400);
    expect(response.headers.get('x-correlation-id')).toBe('corr-1');
    const body = await response.json();
    expect(body).toEqual({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: 'Inválido', details: { email: ['obrigatório'] } },
    });
  });

  it('converte exceção desconhecida em 500 sem vazar detalhes internos', async () => {
    const response = toHttpResponse(new Error('segredo'), 'corr-2');
    expect(response.status).toBe(500);
    const body = await response.json();
    expect(body.error.code).toBe('INTERNAL_SERVER_ERROR');
  });

  it('RateLimitedError define status 429 e retryAfterSeconds', () => {
    const error = new RateLimitedError(45);
    expect(error.status).toBe(429);
    expect(error.details).toEqual({ retryAfterSeconds: 45 });
  });
});
