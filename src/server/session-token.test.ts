import { describe, expect, it } from 'vitest';
import { createHash, randomBytes } from 'node:crypto';
import {
  hashSessionToken,
  SESSION_ABSOLUTE_TTL_MS,
  SESSION_TTL_MS,
  sessionExpiry,
} from '@/server/session-token';

/** Token opaco de sessão: imprevisível, com hash estável e TTL curto (R-41, SB-04). */

describe('hashSessionToken', () => {
  it('é determinístico para o mesmo token', () => {
    const token = randomBytes(32).toString('base64url');

    expect(hashSessionToken(token)).toBe(hashSessionToken(token));
  });

  it('produz SHA-256 hexadecimal de 64 caracteres', () => {
    const hash = hashSessionToken('token-qualquer');

    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).toBe(createHash('sha256').update('token-qualquer').digest('hex'));
  });

  it('difere para tokens diferentes', () => {
    expect(hashSessionToken('a')).not.toBe(hashSessionToken('b'));
  });
});

describe('sessionExpiry', () => {
  it('expira 30 minutos após o instante informado', () => {
    const base = 1_700_000_000_000;

    const expiresAt = sessionExpiry(base);

    expect(expiresAt.getTime()).toBe(base + SESSION_TTL_MS);
  });

  it('mantém TTL dentro da faixa de 15 a 60 minutos exigida por SB-04', () => {
    expect(SESSION_TTL_MS).toBeGreaterThanOrEqual(15 * 60 * 1000);
    expect(SESSION_TTL_MS).toBeLessThanOrEqual(60 * 60 * 1000);
  });

  it('define duração absoluta máxima de 8 horas', () => {
    expect(SESSION_ABSOLUTE_TTL_MS).toBe(8 * 60 * 60 * 1000);
  });
});
