import { afterEach, describe, expect, it, vi } from 'vitest';
import { logger, redactFields } from '@/lib/logger';

describe('redactFields', () => {
  it('masks top-level sensitive keys', () => {
    const clean = redactFields({
      email: 'user@example.com',
      password: 'plain-password',
      tokenHash: 'abc123',
      cpf: '12345678900',
    });

    expect(clean['email']).toBe('user@example.com');
    expect(clean['password']).toBe('[REDACTED]');
    expect(clean['tokenHash']).toBe('[REDACTED]');
    expect(clean['cpf']).toBe('[REDACTED]');
  });

  it('masks sensitive keys in nested objects and arrays', () => {
    const clean = redactFields({
      payload: {
        user: { secret: 'top-secret', name: 'Ana' },
        items: [{ authorization: 'Bearer xyz', ok: true }],
      },
    });

    expect(clean['payload']).toEqual({
      user: { secret: '[REDACTED]', name: 'Ana' },
      items: [{ authorization: '[REDACTED]', ok: true }],
    });
  });

  it('handles circular references without throwing', () => {
    const cyclic: Record<string, unknown> = { label: 'root' };
    cyclic['self'] = cyclic;

    const clean = redactFields(cyclic);

    expect(clean['label']).toBe('root');
    expect(clean['self']).toBe('[CIRCULAR]');
  });

  it('truncates deeply nested objects beyond max depth', () => {
    const deep = { l1: { l2: { l3: { l4: { l5: { cnpj: '00000000000100' } } } } } };

    const clean = redactFields(deep);

    expect(clean['l1']).toEqual({
      l2: { l3: { l4: { l5: '[TRUNCATED]' } } },
    });
  });
});

describe('logger', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('emits structured JSON with redacted nested fields', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    logger.error('failure', { context: { password: 'hidden' }, correlationId: 'cid-1' });

    expect(errorSpy).toHaveBeenCalledTimes(1);
    const parsed = JSON.parse(String(errorSpy.mock.calls[0]?.[0])) as Record<string, unknown>;
    expect(parsed['correlationId']).toBe('cid-1');
    expect(parsed['context']).toEqual({ password: '[REDACTED]' });
  });

  it('omits debug logs by default when LOG_LEVEL is unset', () => {
    vi.stubEnv('LOG_LEVEL', '');
    const infoSpy = vi.spyOn(console, 'info').mockImplementation(() => undefined);

    logger.debug('Sessão validada.', { userId: 'u-1' });

    expect(infoSpy).not.toHaveBeenCalled();
  });

  it('emits debug logs when LOG_LEVEL is set to debug', () => {
    vi.stubEnv('LOG_LEVEL', 'debug');
    const infoSpy = vi.spyOn(console, 'info').mockImplementation(() => undefined);

    logger.debug('Sessão validada.', { userId: 'u-1' });

    expect(infoSpy).toHaveBeenCalledTimes(1);
    const parsed = JSON.parse(String(infoSpy.mock.calls[0]?.[0])) as Record<string, unknown>;
    expect(parsed['level']).toBe('debug');
  });
});
