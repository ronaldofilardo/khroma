import { createHash, randomBytes } from 'node:crypto';

/**
 * Token de sessão opaco (R-41, SB-04).
 * O banco guarda apenas o hash SHA-256. O token bruto existe só no cookie HttpOnly.
 * SHA-256 é aceitável aqui: o token é aleatório de 256 bits, não uma senha.
 */

export const SESSION_TTL_MS = 30 * 60 * 1000;
export const SESSION_REFRESH_THRESHOLD_MS = 5 * 60 * 1000;
export const SESSION_ABSOLUTE_TTL_MS = 8 * 60 * 60 * 1000;
export const SESSION_COOKIE_NAME = 'khroma_session';

export function createSessionToken(): { token: string; tokenHash: string } {
  const token = randomBytes(32).toString('base64url');
  return { token, tokenHash: hashSessionToken(token) };
}

export function hashSessionToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function sessionExpiry(now = Date.now()): Date {
  return new Date(now + SESSION_TTL_MS);
}
