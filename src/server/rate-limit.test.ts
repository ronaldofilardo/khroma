import { describe, expect, it } from 'vitest';
import { consume } from './rate-limit';

describe('consume', () => {
  it('permite requisições até o limite e bloqueia a seguinte com retryAfterSeconds', () => {
    const key = `test-limit-${Date.now()}`;
    expect(consume({ key, limit: 2, windowMs: 1_000 }, 1_000).allowed).toBe(true);
    expect(consume({ key, limit: 2, windowMs: 1_000 }, 1_100).allowed).toBe(true);
    const blocked = consume({ key, limit: 2, windowMs: 1_000 }, 1_200);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThanOrEqual(1);
  });

  it('libera novamente após a janela deslizante expirar', () => {
    const key = `test-expire-${Date.now()}`;
    expect(consume({ key, limit: 1, windowMs: 1_000 }, 1_000).allowed).toBe(true);
    expect(consume({ key, limit: 1, windowMs: 1_000 }, 1_500).allowed).toBe(false);
    expect(consume({ key, limit: 1, windowMs: 1_000 }, 2_500).allowed).toBe(true);
  });
});
